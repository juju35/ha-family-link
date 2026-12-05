"""The screenshot comparator sees every channel: `python -m unittest discover -s scripts -p "test_*.py"`.

A comparison on the alpha channel alone (`ImageChops.difference(a, b).getbbox()` on RGBA, Pillow >= 11) calls two
opaque captures of different colours identical, and a changed screenshot would never be rewritten. These tests pin
the opposite.
"""

import importlib.util
import sys
import tempfile
import types
import unittest
from pathlib import Path

from PIL import Image

# The comparator does not need a browser: let the module load where Playwright is not installed.
try:
    import playwright.async_api  # noqa: F401
except ImportError:
    stub = types.ModuleType("playwright.async_api")
    stub.async_playwright = None
    sys.modules.setdefault("playwright", types.ModuleType("playwright"))
    sys.modules["playwright.async_api"] = stub

spec = importlib.util.spec_from_file_location("screenshots", Path(__file__).with_name("screenshots.py"))
shots = importlib.util.module_from_spec(spec)
spec.loader.exec_module(shots)


class Comparator(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "shot.png"

    def test_opaque_png_of_another_colour_is_rewritten(self):
        # Same (opaque) alpha everywhere: only the RGB channels differ.
        Image.new("RGBA", (8, 8), (255, 0, 0, 255)).save(self.path)
        self.assertTrue(shots.save_png(Image.new("RGBA", (8, 8), (0, 0, 255, 255)), self.path))
        with Image.open(self.path) as saved:
            self.assertEqual(saved.convert("RGBA").getpixel((0, 0)), (0, 0, 255, 255))

    def test_one_channel_one_step_is_rewritten(self):
        Image.new("RGB", (8, 8), (128, 128, 128)).save(self.path)
        self.assertTrue(shots.save_png(Image.new("RGB", (8, 8), (128, 128, 129)), self.path))

    def test_translucent_same_alpha_other_colour_differs(self):
        a = Image.new("RGBA", (8, 8), (0, 255, 0, 128))
        b = Image.new("RGBA", (8, 8), (255, 0, 255, 128))
        self.assertFalse(shots.same_pixels(a, b))

    def test_identical_pixels_are_kept(self):
        Image.new("RGBA", (8, 8), (51, 102, 204, 255)).save(self.path, compress_level=0)
        before = self.path.read_bytes()
        self.assertFalse(shots.save_png(Image.new("RGB", (8, 8), (51, 102, 204)), self.path))
        self.assertEqual(self.path.read_bytes(), before)

    def test_other_size_is_rewritten(self):
        Image.new("RGB", (8, 8), (51, 102, 204)).save(self.path)
        self.assertTrue(shots.save_png(Image.new("RGB", (8, 9), (51, 102, 204)), self.path))


if __name__ == "__main__":
    unittest.main()

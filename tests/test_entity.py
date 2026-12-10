"""Entities stay clear of the APIs Home Assistant 2026.12 deprecates (BaseTrackerEntity.battery_level, DeviceInfo as a dict)."""

from __future__ import annotations

import dataclasses
from types import SimpleNamespace
from typing import Any

import pytest

from custom_components.family_link import entity
from custom_components.family_link.const import DOMAIN
from custom_components.family_link.device_tracker import ChildTracker


def test_tracker_does_not_override_battery_level() -> None:
    # Home Assistant warns at class creation when a tracker overrides battery_level (unsupported from 2027.7)
    assert "battery_level" not in ChildTracker.__dict__


class _ReportedKeys:
    """Stands for the deprecated TypedDict keys of the DeviceInfo dataclass: any read fails the test."""

    def __get__(self, instance: Any, owner: type) -> Any:
        raise AssertionError(f"{owner.__name__}.__optional_keys__ read; use dataclasses.fields()")


@dataclasses.dataclass(kw_only=True, slots=True)
class _DataclassDeviceInfo:
    """DeviceInfo as Home Assistant 2026.12 defines it: a dataclass whose item access is deprecated."""

    identifiers: set[tuple[str, str]] | None = None
    name: str | None = None
    manufacturer: str | None = None
    model: str | None = None
    entry_type: Any = None
    configuration_url: str | None = None
    via_device_id: str | None = None
    via_device: tuple[str, str] | None = None

    def __getitem__(self, key: str) -> Any:
        raise AssertionError(f"device_info[{key!r}] read; read the attribute")

    def __setitem__(self, key: str, value: Any) -> None:
        raise AssertionError(f"device_info[{key!r}] set; set the attribute")


_DataclassDeviceInfo.__optional_keys__ = _ReportedKeys()  # type: ignore[attr-defined]


def _device_entity(child_device_ids: dict[str, str], model: str | None = "Pixel 8") -> entity.DeviceEntity:
    device = SimpleNamespace(name="Pixel 8", model=model)
    usage = SimpleNamespace(devices={"dev1": device})
    child = SimpleNamespace(member=SimpleNamespace(name="Alex"), usage=usage)
    coordinator = SimpleNamespace(
        data=SimpleNamespace(children={"child1": child}),
        child_device_ids=child_device_ids,
        async_add_listener=lambda *_: lambda: None,
    )
    return entity.DeviceEntity(coordinator, "child1", "dev1", "screen_time")  # type: ignore[arg-type]


@pytest.mark.parametrize("dataclass_api", [False, True], ids=["typeddict", "dataclass"])
def test_device_info_built_without_item_access(monkeypatch: pytest.MonkeyPatch, dataclass_api: bool) -> None:
    if dataclass_api:
        monkeypatch.setattr(entity, "DeviceInfo", _DataclassDeviceInfo)
    info = _device_entity({"child1": "registry-id"})._attr_device_info
    get = (lambda key: getattr(info, key)) if dataclass_api else info.get
    assert get("identifiers") == {(DOMAIN, "dev1")}
    assert get("model") == "Pixel 8"
    if dataclass_api or "via_device_id" in entity.device_info_keys():
        assert get("via_device_id") == "registry-id"
    else:
        assert get("via_device") == (DOMAIN, "child1")


def test_device_info_links_by_identifier_without_parent(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(entity, "DeviceInfo", _DataclassDeviceInfo)
    info = _device_entity({}, model=None)._attr_device_info
    assert info.via_device == (DOMAIN, "child1")
    assert info.via_device_id is None and info.model is None


def test_device_info_keys_reads_dataclass_fields(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(entity, "DeviceInfo", _DataclassDeviceInfo)
    assert {"via_device_id", "model", "identifiers"} <= entity.device_info_keys()

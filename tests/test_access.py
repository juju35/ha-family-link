"""Changing the parental controls is for administrators and automations."""

from datetime import time

import pytest
from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import Unauthorized

from custom_components.family_link.const import DOMAIN
from custom_components.family_link.time import ScheduleTime

from .data import CHILD
from .test_init import setup

PHONE = {"child": "Alex", "device": "Pixel 8"}
GUARDED = [
    (DOMAIN, "lock", PHONE),
    (DOMAIN, "unlock", PHONE),
    (DOMAIN, "add_bonus", {**PHONE, "minutes": 30}),
    (DOMAIN, "revoke_bonus", PHONE),
    (DOMAIN, "set_app", {"child": "Alex", "app": "Minecraft", "mode": "always_allow"}),
    (DOMAIN, "emergency", PHONE),
    (DOMAIN, "school_mode", {"child": "Alex", "enable": False}),
    (DOMAIN, "set_schedule", {"child": "Alex", "kind": "bedtime", "days": ["fri"], "enable": False}),
    (DOMAIN, "schedule_today", {"child": "Alex", "kind": "bedtime", "enable": False}),
    (DOMAIN, "set_daily_limit", {"child": "Alex", "minutes": 600}),
    (DOMAIN, "refresh_location", {"child": "Alex"}),
    ("switch", "turn_off", {"entity_id": "switch.pixel_8_lock"}),
    ("switch", "turn_off", {"entity_id": "switch.alex_bedtime"}),
    ("switch", "turn_off", {"entity_id": "switch.alex_school_mode"}),
]


@pytest.mark.parametrize(("domain", "service", "data"), GUARDED)
async def test_refused_to_other_users(
    hass: HomeAssistant, aioclient_mock, hass_read_only_user, domain: str, service: str, data: dict
) -> None:
    await setup(hass, aioclient_mock)
    # A regular user: may control every entity, is not an administrator
    hass_read_only_user.groups = [await hass.auth.async_get_group("system-users")]
    hass_read_only_user.invalidate_cache()
    before = len(aioclient_mock.mock_calls)
    with pytest.raises(Unauthorized):
        await hass.services.async_call(
            domain, service, data, blocking=True, context=Context(user_id=hass_read_only_user.id)
        )
    assert len(aioclient_mock.mock_calls) == before


async def test_every_changing_entity_is_guarded(hass: HomeAssistant, aioclient_mock, hass_read_only_user) -> None:
    await setup(hass, aioclient_mock)
    hass_read_only_user.groups = [await hass.auth.async_get_group("system-users")]
    hass_read_only_user.invalidate_cache()
    context = Context(user_id=hass_read_only_user.id)
    calls = {
        "button": ("press", {}),
        "number": ("set_value", {"value": 600}),
        "select": ("select_option", {}),
    }
    tried = set()
    for domain, (service, extra) in calls.items():
        for state in hass.states.async_all(domain):
            if state.entity_id.endswith("_ring"):
                continue
            values = {"option": state.attributes["options"][0]} if domain == "select" else extra
            with pytest.raises(Unauthorized):
                await hass.services.async_call(
                    domain, service, {"entity_id": state.entity_id, **values}, blocking=True, context=context
                )
            tried.add(domain)
    assert tried == set(calls)


async def test_allowed(hass: HomeAssistant, aioclient_mock, hass_read_only_user, hass_admin_user) -> None:
    await setup(hass, aioclient_mock)
    hass_read_only_user.groups = [await hass.auth.async_get_group("system-users")]
    hass_read_only_user.invalidate_cache()
    admin, other = Context(user_id=hass_admin_user.id), Context(user_id=hass_read_only_user.id)
    await hass.services.async_call(DOMAIN, "lock", PHONE, blocking=True, context=admin)
    assert hass.states.get("switch.pixel_8_lock").state == "on"
    await hass.services.async_call(
        "switch", "turn_off", {"entity_id": "switch.pixel_8_lock"}, blocking=True, context=admin
    )
    assert hass.states.get("switch.pixel_8_lock").state == "off"
    # An automation has no user; ringing and refreshing stay open
    await hass.services.async_call(DOMAIN, "lock", PHONE, blocking=True, context=Context())
    await hass.services.async_call(DOMAIN, "ring", PHONE, blocking=True, context=other)
    await hass.services.async_call(DOMAIN, "refresh", {}, blocking=True, context=other)


async def test_schedule_times_are_guarded(hass: HomeAssistant, aioclient_mock, hass_read_only_user) -> None:
    """The time entities are disabled by default: the entity itself is called."""
    entry = await setup(hass, aioclient_mock)
    hass_read_only_user.groups = [await hass.auth.async_get_group("system-users")]
    hass_read_only_user.invalidate_cache()
    entity = ScheduleTime(entry.runtime_data, CHILD, "bedtime", "start", 5)
    entity.hass = hass
    entity.async_set_context(Context(user_id=hass_read_only_user.id))
    before = len(aioclient_mock.mock_calls)
    with pytest.raises(Unauthorized):
        await entity.async_set_value(time(23, 0))
    assert len(aioclient_mock.mock_calls) == before

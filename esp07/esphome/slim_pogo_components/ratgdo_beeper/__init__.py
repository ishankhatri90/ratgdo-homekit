# shortcut: local copy of upstream beeper minus its esp32 DEPENDENCIES; drop when upstream supports esp8266
import esphome.codegen as cg
from esphome.components import rtttl
from esphome.components.ratgdo import (
    RATGDO_CLIENT_SCHMEA,
    ratgdo_ns,
    register_ratgdo_child,
    subscribe_door_action_delayed,
)
import esphome.config_validation as cv
from esphome.const import CONF_ID

DEPENDENCIES = ["ratgdo", "rtttl"]

CONF_RTTTL = "rtttl"
CONF_SONG = "song"

RATGDOBeeper = ratgdo_ns.class_("RATGDOBeeper", cg.Component)

CONFIG_SCHEMA = cv.Schema(
    {
        cv.GenerateID(): cv.declare_id(RATGDOBeeper),
        cv.Required(CONF_RTTTL): cv.use_id(rtttl.Rtttl),
        cv.Required(CONF_SONG): cv.string,
    }
).extend(RATGDO_CLIENT_SCHMEA)


async def to_code(config):
    var = cg.new_Pvariable(config[CONF_ID])
    await cg.register_component(var, config)
    cg.add(var.set_rtttl(await cg.get_variable(config[CONF_RTTTL])))
    cg.add(var.set_song(config[CONF_SONG]))
    await register_ratgdo_child(var, config)
    subscribe_door_action_delayed()

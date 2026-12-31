#pragma once
// shortcut: own beeper because upstream's still needs an ESP32; drop when upstream supports esp8266
#include "esphome/components/ratgdo/ratgdo.h"
#include "esphome/components/rtttl/rtttl.h"
#include "esphome/core/component.h"

namespace esphome::ratgdo {

// Plays the song again and again while a delayed door action waits. It looks by itself instead of waiting for
// rtttl's on_finished_playback: that comes while rtttl is still stopping, and a song started there is cut off.
class RATGDOBeeper : public RATGDOClient, public Component {
public:
    void loop() override
    {
        if (this->enabled_ && *this->parent_->door_action_delayed == DoorActionDelayed::YES && !this->beeper_->is_playing())
            this->beeper_->play(this->song_);
    }
    void set_enabled(bool enabled) { this->enabled_ = enabled; }
    void set_song(std::string song) { this->song_ = song; }
    void set_rtttl(rtttl::Rtttl* r) { this->beeper_ = r; }

protected:
    rtttl::Rtttl* beeper_;
    std::string song_;
    bool enabled_{true};
};

} // namespace esphome::ratgdo

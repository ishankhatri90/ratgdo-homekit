#pragma once
// shortcut: local copy of upstream beeper minus its esp32 DEPENDENCIES; drop when upstream supports esp8266
#include "esphome/components/ratgdo/ratgdo.h"
#include "esphome/components/rtttl/rtttl.h"
#include "esphome/core/component.h"

namespace esphome::ratgdo {

// Plays the song when a delayed door action starts and repeats it until the delay ends.
class RATGDOBeeper : public RATGDOClient, public Component {
public:
    void setup() override
    {
        this->parent_->subscribe_door_action_delayed([this](DoorActionDelayed state) {
            if (state == DoorActionDelayed::YES && this->enabled_) {
                this->repeat_ = true;
                this->beeper_->play(this->song_);
            } else if (state == DoorActionDelayed::NO) {
                this->repeat_ = false;
            }
        });
    }
    void finished_playback()
    {
        if (this->repeat_)
            this->beeper_->play(this->song_);
    }
    void set_enabled(bool enabled) { this->enabled_ = enabled; }
    void set_song(std::string song) { this->song_ = song; }
    void set_rtttl(rtttl::Rtttl* r) { this->beeper_ = r; }

protected:
    rtttl::Rtttl* beeper_;
    std::string song_;
    bool repeat_{false};
    bool enabled_{true};
};

} // namespace esphome::ratgdo

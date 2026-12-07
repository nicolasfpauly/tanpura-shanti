# Hold further uploads — USB/startup incident not isolated

The 0.3.0-rc1 SysEx transfer completed and T1 committed it. Installation was
never verified over MIDI: the OP-1 disappeared from USB/MIDI and the user
reported a frozen or black screen, including after one USB-connected restart.

Update: the user then restarted without the USB cable and reported that
everything works. Device recovery is therefore user-confirmed. No rollback,
reset, deletion or firmware rewrite was performed. It is not yet established
whether the cause was USB at startup, the new plugin, or another interaction.

Host sanitizer/loader checks did not establish hardware safety. Do not send this
KNL again until the USB/startup interaction is understood. Root cause is unconfirmed.
The last verified working release is native-cloud-rc3 / 0.2.0-rc3.

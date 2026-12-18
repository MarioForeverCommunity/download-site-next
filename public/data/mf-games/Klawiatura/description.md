# Klawiatura

[web]: https://mario.games.nonk.dev
[blast]: https://nutblast.schwung.us

**Klawiatura** (a.k.a. **Mario Together**) is an enhanced port of Mario Forever 4.0, written in plain C.

Check out [the releases](https://github.com/toggins/Klawiatura/releases/latest) or [**play in your browser**][web] to get started.

## Features

- **Online multiplayer with up to 8 players**
- Basic mod system with custom levels and worlds
- Native support for Windows, Linux, and [web browsers][web]
- Keyboard and gamepad support

### Restorations

- Original map screens (1.16.1 - 3.0)
- Checkpoints in main worlds (4.4+)
- Hammer Bro fights (5.08+)
- Koopa Troopa Liberation, Starman Running and World of Stupidity (4.4 - 6.0+)

### Enhancements

- Stereo sound panning
- Minor graphics and audio fixes
- Improved physics and interactions

## Multiplayer

> [!NOTE]
> If you have trouble connecting to lobbies, check [NutBlast's troubleshooting section](https://nutblast.schwung.us/?tab=readme-ov-file#troubleshooting).

Multiplayer is the main kicker of this project. You can host and find lobbies through NutBlast master-servers. Lobbies can hold up to 8 players. If you aren't satisfied with the public master-server instance, you can host your own [NutBlaster][blast] and set your server address to it in the settings.

**Make sure your game's version and checksum match with other players you want to play with.** Your checksum is only affected by mods that have level and/or world files and the order in which they are loaded. Lobbies are filtered based on your game's version and checksum.

If you're going to update Klawiatura by overwriting your older build, **clear your data folder first** so you don't get any incorrect checksums.

> [!TIP]
> **Discord integration is available for 64-bit Desktop builds.** You can invite other players to your lobbies through Discord, as long as they can connect to the same [NutBlaster][blast] as you.

## Launch options

You can adjust Klawiatura with these launch options:

| Command               | Arguments | Description                                                                                                                                         |
| --------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `-d`, `-data`         | `<path>`  | Sets the data folder path to load mods from. Note that every folder in this path will be considered a mod and will be loaded in alphabetical order. |
| `-s`, `-force_shader` |           | Skip checking supported OpenGL extensions. Useful if running under RenderDoc or WSL, where the checks fail even if the game runs fine otherwise.    |

## Attribution

**This project's source code is public-domain under the terms of [the Unlicense](https://unlicense.org). Refer to [the provided copy](/UNLICENSE) of the license for more info.**

This is a free, open-source project not created for any sort of profit. We do not condone any commercial use of this project.

Mario, related characters and original assets belong to Nintendo. Mario Forever is an unofficial fangame created by Buziol, and all of the custom assets that form Mario Together, which is built on top of Mario Forever, are created by individuals and communities listed in the game's main menu credits.

Copying, modifying, and/or porting this project does not make the aforementioned materials your work.

- [SDL](https://github.com/libsdl-org/SDL), [SDL_GameControllerDB](https://github.com/mdqinc/SDL_GameControllerDB), [SDL_mixer](https://github.com/libsdl-org/SDL_mixer) © Sam Lantinga ([Zlib License](https://github.com/libsdl-org/SDL/blob/main/LICENSE.txt))
- [GLAD](https://github.com/Dav1dde/glad) © David Herberth ([MIT License](https://github.com/Dav1dde/glad/blob/glad2/LICENSE))
- [cglm](https://github.com/recp/cglm) © Recep Aslantas ([MIT License](https://github.com/recp/cglm/blob/master/LICENSE))
- [yyjson](https://github.com/ibireme/yyjson) © Yaoyuan Guo ([MIT License](https://github.com/ibireme/yyjson/blob/master/LICENSE))
- [GekkoNet](https://github.com/HeatXD/GekkoNet) © Jamie Meyer ([BSD-2-Clause License](https://github.com/HeatXD/GekkoNet/blob/main/LICENSE))
- [Discord Social SDK](https://discord.com/developers/social-sdk) © Discord
- [JSZip](https://github.com/Stuk/jszip) © Stuart Knightley ([MIT License](https://github.com/Stuk/jszip/blob/main/LICENSE.markdown))

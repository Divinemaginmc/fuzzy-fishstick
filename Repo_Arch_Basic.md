# Root folder layout

This document describes the repository root layout, what each folder is for, and its current state.

## Overview

```text
Vexia-follow-up/
├── app/             main Android application
├── avator/          avatar and 3D model Android modules
│   ├── dragonbones/  DragonBones animation Android library
│   ├── fbx/          FBX model Android native library
│   └── mmd/          MMD model runtime and preview module
├── ci/              CI and local automation scripts
├── docs/            project documentation and documentation assets
├── examples/        JavaScript/TypeScript tool package examples
├── gradle/          Gradle wrapper and version catalog
├── llm/             local large-model Android modules
│   ├── llama/        llama.cpp local inference Android module
│   └── mnn/          MNN local inference Android module
├── quickjs/         QuickJS JNI module
├── showerclient/    Shower virtual display client library
├── terminal/        VexiaTerminalCore Git submodule
├── tools/           development, debugging and build helper tools
└── web-chat/        React + Vite web chat frontend
```

## Folder details

### [`app`](app/)

The main Vexia Android application module. The app UI, business logic, Android resources,
tool system, project templates and ObjectBox models all live here, and the module also wires
up every local native capability. Most of the code that ends up in the APK is in this folder.

### [`ci`](ci/)

CI and local automation scripts, including PR merge-candidate classification, repository
hygiene, localization, Markdown, Android dependency preparation and their unit tests.
GitHub Actions prepares the runner, aggregates the fast checks, and orchestrates the WebChat,
ToolPkg and Android build commands by scope.

### [`docs`](docs/)

Project documentation and documentation assets: the core developer handbook, script and tool
package development guides, architecture and protocol documents, and the static assets such as
the images used by the README.

### [`avator`](avator/)

Collects the Android modules that deal with avatars and models. Gradle still references these
subdirectories under their original module names.

### [`avator/dragonbones`](avator/dragonbones/)

DragonBones Android library module. It loads, renders and animates DragonBones skeletal models
through C++, OpenGL and JNI, and wraps that for Android View and Compose use cases.

### [`examples`](examples/)

Collection of tool package and script examples, mostly in JavaScript and TypeScript, covering
chat, search, drawing, browser automation, system control, maps and other extension scenarios.
Files with the same name as `.ts` and `.js` are usually the source example and the executable
version respectively.

### [`avator/fbx`](avator/fbx/)

FBX Android native runtime module. It parses FBX models through the `ufbx` C library and
provides the foundation for FBX avatars and model previews in the app. `ufbx` is fetched by
CMake from the upstream repository, using `main` by default.

### [`gradle`](gradle/)

Gradle build support directory: the Gradle wrapper configuration and the project-wide version
catalog `libs.versions.toml`.

### [`llm`](llm/)

Central directory for the local large-model Android modules. Gradle still references these
subdirectories under their original module names.

### [`llm/llama`](llm/llama/)

llama.cpp Android native integration module. It integrates llama.cpp through CMake/JNI and
gives the app local inference for large language models in formats such as GGUF. The upstream
llama.cpp sources are fetched by CMake from the ggml-org repository, using the upstream main
branch by default.

### [`avator/mmd`](avator/mmd/)

MMD model Android runtime and preview module, including the native integration for model
rendering and third-party components such as Bullet3. Bullet3 is fetched by CMake from the
upstream repository, using the upstream main branch by default.
`UPSTREAM_SABA_VIEWER_MAPPING.md` records the mapping to the upstream Saba Viewer.

### [`llm/mnn`](llm/mnn/)

MNN Android native integration module. It integrates Alibaba MNN through CMake/Gradle and
provides local model inference plus the related native AI capabilities. The MNN sources are
fetched by CMake from the upstream repository, using the upstream main branch by default.

### [`quickjs`](quickjs/)

The QuickJS JNI module itself, containing the QuickJS C sources, the JNI runtime, the Kotlin
wrapper and the host bridge.

Its README states explicitly that the module is not wired into `app` yet.

### [`showerclient`](showerclient/)

Shower client Android library. It connects to a Shower server, creates a virtual display, sends
touch and key events, requests screenshots, and offers an optional video decoding and rendering
component. The host application injects `ShellRunner` and handles the Binder broadcasts.

### [`terminal`](terminal/)

Git submodule for [VexiaTerminalCore](https://github.com/AAswordman/VexiaTerminalCore),
exposed as the `:terminal` Gradle project.

### [`tools`](tools/)

Development, debugging, build and runtime helper tools: JavaScript/ADB execution scripts,
ToolPkg debugging and hooks, Shower service tools, the Compose DSL generator, the MCP bridge,
native ripgrep, string handling, memory analysis, and desktop plus Android helper projects.
(Build and test content is being migrated to `ci`: Python scripts move to a named folder under
`ci/script`, tools move to `ci/tools`, while tools that ship inside the app will use the
`tools_built-in` directory.)

### [`web-chat`](web-chat/)

The web chat frontend bundled with the app, built with React, Vite and TypeScript. The built
static files are copied into `app/src/main/assets/web-chat` by the sync script.

## Notes

- `app`, `avator/dragonbones`, `terminal`, `llm/mnn`, `llm/llama`, `avator/mmd`, `avator/fbx`,
  `showerclient` and `quickjs` are the Gradle modules declared in the root `settings.gradle.kts`.
- Third-party directories still maintained as Git submodules are listed in the root
  `.gitmodules`.

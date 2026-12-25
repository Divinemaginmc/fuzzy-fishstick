<h1 align="center">
  <img src="app/src/main/assets/logo.svg" width="56" height="56" align="absmiddle" alt=""> Vexia AI
</h1>

<p align="center">
  <b>The open-source AI agent for Android.</b><br>
  Chat, tools, a terminal, device automation and long-term memory — one agent that does the work instead of describing it.
</p>

<p align="center">
  <a href="https://github.com/Divinemaginmc/fuzzy-fishstick/commits/main"><img src="https://img.shields.io/github/last-commit/Divinemaginmc/fuzzy-fishstick?label=last%20commit" alt="Last commit"></a>
  <img src="https://img.shields.io/badge/platform-Android%208.0%2B%20%C2%B7%20arm64--v8a-3ddc84?logo=android&logoColor=white" alt="Platform: Android 8.0+, arm64-v8a">
  <img src="https://img.shields.io/badge/language-Kotlin%20%C2%B7%20Compose-7f52ff?logo=kotlin&logoColor=white" alt="Kotlin and Jetpack Compose">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MITNC--1.0-blue" alt="License: MITNC-1.0"></a>
  <a href="https://github.com/Divinemaginmc/fuzzy-fishstick/stargazers"><img src="https://img.shields.io/github/stars/Divinemaginmc/fuzzy-fishstick?color=yellow" alt="GitHub stars"></a>
  <a href="https://github.com/Divinemaginmc/fuzzy-fishstick/issues"><img src="https://img.shields.io/github/issues/Divinemaginmc/fuzzy-fishstick" alt="Open issues"></a>
  <a href="https://github.com/Divinemaginmc/fuzzy-fishstick/blob/main/docs/README.md"><img src="https://img.shields.io/badge/docs-read%20the%20guides-blue" alt="Documentation"></a>
</p>

<p align="center">
  <img src="docs/assets/readme/vexia-ai-banner-en.png" alt="Vexia AI — the open-source AI agent for Android" width="100%">
</p>

---

## What Vexia is

Vexia is a source-available AI agent platform for Android. It connects cloud models, custom OpenAI-compatible endpoints and local models to the things a phone can actually do — system capabilities, terminals, browsers, files and project workspaces — so the agent can retrieve information, process files, write and run code, and drive the device itself.

Everything runs on the phone. Chats, characters, memories and model configuration stay local; requests go from the device to whichever provider endpoint you configure.

## Highlights

| | |
|---|---|
| **A real task workspace** | Attachments, workspace context, live tool-execution progress, file diffs and multi-turn tasks in one conversation |
| **Any model you like** | Cloud providers, compatible endpoints and key pools, plus local MNN and GGUF inference through llama.cpp |
| **Deep Android integration** | Accessibility, Shizuku and Root-level automation, screen understanding, and a full built-in browser agent |
| **A terminal in your pocket** | Ubuntu 24.04 user space via PRoot, SSH/SFTP, Git, SQLite, APKTool and multi-session terminals |
| **Memory and characters** | Graph memory, hybrid retrieval, character cards and multi-character group chats with per-character tooling |
| **Composable automation** | ToolPkg extensions, MCP services, Skills and a visual workflow engine, all from one marketplace |

## Main features

<details>
<summary><b>AI chat and models</b></summary>

- Add images, audio, video, documents, and workspace files to conversation context
- Use message branches, chat-history grouping and migration, automatic summaries, context limits, and parallel conversations
- Connect OpenAI Chat/Responses, Anthropic, Gemini, and many compatible services, with additional providers available through ToolPkg
- Manage multiple model configurations, parameters, key pools, and connection tests
- Assign separate models to chat, memory, summarization, UI control, and other tasks
- Run local inference with built-in MNN support or run GGUF models with llama.cpp
- Connect to local model services such as Ollama and LM Studio

</details>

<details>
<summary><b>Tools, device automation and browser agent</b></summary>

- Use built-in tools for files, networking, search, media, system operations, software management, and development
- Choose among Allow automatically, Ask every time, and Deny for each tool; the default setting asks for permission
- Automate Android interfaces through Accessibility, ADB-level debugging access provided by Shizuku, or Root
- Use PhoneAgent/AutoGLM with visual screen understanding to perform actions; capabilities such as virtual displays require the appropriate permissions and device support
- Use the built-in browser with tabs, history, bookmarks, downloads, permissions, multiple windows, and user scripts
- Let the browser agent inspect page structure, click elements, enter text, scroll, send key presses, and capture screenshots
- Use OCR, image understanding, the camera, FFmpeg, web access, and file transfer tools

</details>

<details>
<summary><b>Project workspaces and terminal</b></summary>

- Start from Web, Android, Flutter, Node.js, TypeScript, Python, Java, Go, and other project templates
- Use a file tree, code editor, syntax highlighting, live previews, change tracking, backups, and export tools
- Bind a workspace to a chat so the AI can read project rules, reference files, and modify code
- Access app-internal directories, SAF, SFTP, and SSH file systems as workspaces
- Run an Ubuntu 24.04 ARM64 user space through PRoot by default, with chroot available on supported setups
- Use multiple terminal sessions, Python, Node.js, vim, SSH, tmux, custom keys, and custom package sources
- Work with development tools including Logcat, SQLite, Git, APKTool, and HTML packaging

</details>

<details>
<summary><b>Memory, characters and chat management</b></summary>

- Manage multiple memory spaces, imported and chunked documents, editable node relationships, and hybrid search
- Extract information from conversations and attachments, then use temporal, semantic, and relational retrieval for long-term memory
- Import, export, back up, and share character cards by QR code, including Tavern JSON/PNG formats
- Bind separate models, memory spaces, tool packages, Skills, and MCP services to each character
- Run multi-character group chats with mentions, separate histories, and collaboration between characters
- Import, export, lock, branch, migrate in bulk, back up, and restore chat records

</details>

<details>
<summary><b>Extension marketplace and workflows</b></summary>

- Search, install, and manage scripts, ToolPkg, Skills, and MCP services through one unified marketplace
- Use the separate prompt and tag marketplace, along with project and Artifact management and publishing flows
- Extend tools, interfaces, model providers, hooks, and runtime behavior through ToolPkg
- Run local or remote MCP services, including launch methods such as uvx and npx
- Build visual workflows from trigger, execution, condition, logic, and data extraction nodes
- Trigger workflows manually, on schedules, through Tasker, intents, voice, or app startup
- Inspect workflow logs and statistics, cancel runs, and manage workflows in batches

</details>

<details>
<summary><b>Voice, avatars and interface</b></summary>

- Use local Chinese and English speech recognition or cloud STT interfaces such as OpenAI and Deepgram
- Use Android system TTS, local ONNX VITS, custom HTTP services, and multiple cloud TTS providers
- Enable continuous voice conversations, background wake-up, custom wake templates, automatic read-aloud, and music queues
- Open Vexia from a floating window, chat bubble, home-screen widget, or the Android default assistant entry point
- Use virtual avatars in DragonBones, WebP, MP4, MMD, glTF/GLB, and FBX formats
- Customize themes, fonts, chat bubbles, backgrounds, toolbars, Markdown rendering, and layouts
- Choose English, Chinese, Korean, Spanish, Malay, Indonesian, Brazilian Portuguese, or Romanian, or follow the system language
- Optionally enable the LAN Web Chat and HTTP API, which are disabled by default; configure a bearer token and assess the risks of LAN exposure before enabling them

</details>

## Quick start

| Item | Description |
|------|-------------|
| **Requirements** | Android 8.0 (API 26) or newer, `arm64-v8a` devices only |
| **Build** | Kotlin + Jetpack Compose, Gradle; see the [Build Guide](docs/doc-src/dev-core/BUILDING.md) |
| **First run** | Install the APK, launch Vexia, follow the setup flow to configure a model and grant permissions |
| **Local models** | MNN models ship through the app; GGUF models are loaded with llama.cpp and need storage headroom |
| **Resources** | Memory and storage use depend on the terminal environment, installed tool packages and local models |

> **Security notice:** only install builds you produced yourself or that come from a source you trust. APKs from unknown sources can be modified and put your data and device at risk.

> **Data and network boundaries:** chats, characters, memories and model configurations are stored locally by the app. Cloud-model requests are sent from your device to the provider endpoint you configure; Vexia does not host chat inference. Marketplace, MCP, Skill, speech and drawing features may connect to third-party services. Web Chat/HTTP API are disabled by default — review network exposure and bearer-token settings before enabling them, and use Android intent/broadcast integrations only with trusted apps.

## Building from source

```bash
git clone https://github.com/Divinemaginmc/fuzzy-fishstick.git
cd fuzzy-fishstick
./gradlew :app:assembleDebug
```

The full build needs the external `subpack.zip`, `jniLibs.zip` and `libs.zip` archives and an initialised `terminal` submodule; the default local STT model is fetched and verified according to `app/config/stt-model-assets.properties`. The [Build Guide](docs/doc-src/dev-core/BUILDING.md) has the details.

| Module | What it provides |
|---|---|
| `app` | The Android application: chat, tools, UI, marketplace, workflows |
| `terminal` | PRoot/terminal runtime used by the workspace |
| `quickjs` | JavaScript engine for ToolPkg and scripts |
| `mnn`, `llama` | Local inference backends |
| `dragonbones`, `mmd`, `fbx` | Avatar renderers |
| `showerclient` | Screen-streaming client |

## Documentation

- [Documentation index](docs/README.md)
- [Contributing guide](docs/doc-src/dev-core/CONTRIBUTING.md)
- [Build guide](docs/doc-src/dev-core/BUILDING.md)
- [Script development guide](docs/SCRIPT_DEV_GUIDE.md) — being translated to English
- [ToolPkg format guide](docs/TOOLPKG_FORMAT_GUIDE.md) — being translated to English

## Milestones

- **April – August 2025 · From AI chat to tool execution**: tool calling, MCP, voice, floating windows, web development, character cards
- **September – December 2025 · Deeper device and development integration**: Ubuntu terminal, memory system, MNN, SSH workspaces, GUI automation, the Skill ecosystem
- **2026 · A mobile agent platform**: workflows, GGUF local inference, the browser agent, character group chat, Web Chat, ToolPkg, the unified marketplace

## Contributing

Contributions to Vexia's scripts, extensions, documentation and core features are welcome — issues and pull requests are read.

- [Contribution guide](docs/doc-src/dev-core/CONTRIBUTING.md)
- [Build guide](docs/doc-src/dev-core/BUILDING.md)
- Community: [Discord](https://discord.gg/sWWErVxpD7) · [QQ group](https://qm.qq.com/q/Sa4fKEH7sO)

### Contributors

<a href="https://github.com/Divinemaginmc/fuzzy-fishstick/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=Divinemaginmc/fuzzy-fishstick" alt="Vexia contributors">
</a>

## Acknowledgements

Thanks to [ChainReactors](https://chainreactors.ai) for free security testing support through its Open Source Guardian program and CYBER platform, which helped review the security of the Vexia marketplace and website.

## License

[MIT + NO CLAUDE (MITNC-1.0)](LICENSE) applies to Vexia's main code and accompanying documentation to the extent authorized by the copyright holders. Licensees may modify, commercialize and redistribute the work subject to the notice and redistribution requirements in Section 1. Anthropic and the other parties defined in Section 2 receive no license. Section 2(c) explains how independent users may choose tools and services for their own purposes.

**The Vexia logo and app icon are excluded from this license.** The copyright registration number for this artwork is `国作登字-2026-F-00271809`. When distributing a derivative, use your own branding and icon or obtain separate permission from the rights holder, unless applicable law allows the use without permission.

Earlier releases retain their original terms. See the respective licenses and package metadata for tools, examples, templates, submodules and third-party materials.

## Star history

<div align="center">
  <a href="https://www.star-history.com/#Divinemaginmc/fuzzy-fishstick&Date">
    <img alt="Star history chart" src="https://api.star-history.com/svg?repos=Divinemaginmc/fuzzy-fishstick&type=Date">
  </a>
</div>

---

<p align="center"><sub>Built by the Vexia team and its contributors.</sub></p>

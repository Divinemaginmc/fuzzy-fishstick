/* METADATA
{
  name: code_runner
  display_name: {
    en: "Code Runner"
  }
  description: { en: "Multi-language code execution. Supports running JavaScript, Python, Ruby, Go, Rust, C and C++ scripts. You can execute code strings directly or run external files, useful for quick tests, automation, and demos." }
  enabledByDefault: true
  
  category: "Development"
  // Multiple tools in this package
  tools: [
    {
      name: run_javascript_es5
      description: { en: "Run custom JavaScript (ES5). Captures console.log output and the final return value." }
      // This tool takes parameters
      parameters: [
        {
          name: script
          description: { en: "JavaScript script content to execute." }
          type: string
          required: true
        }
      ]
    },
    {
      name: run_javascript_file
      description: { en: "Run a JavaScript (ES5) file. Captures console.log output and the final return value." }
      parameters: [
        {
          name: file_path
          description: { en: "Path to the JavaScript file." }
          type: string
          required: true
        }
      ]
    },
    {
      name: run_javascript_node
      description: { en: "Run JavaScript using Node.js. Returns stdout/stderr output." }
      parameters: [
        {
          name: script
          description: { en: "JavaScript script content to execute." }
          type: string
          required: true
        },
        {
          name: node_flags
          description: { en: "Node.js interpreter flags (default: empty). Examples: --trace-warnings, --no-warnings." }
          type: string
          required: false
        }
      ]
    },
    {
      name: run_javascript_node_file
      description: { en: "Run a JavaScript file using Node.js. Returns stdout/stderr output." }
      parameters: [
        {
          name: file_path
          description: { en: "Path to the JavaScript file." }
          type: string
          required: true
        },
        {
          name: node_flags
          description: { en: "Node.js interpreter flags (default: empty). Examples: --trace-warnings, --no-warnings." }
          type: string
          required: false
        }
      ]
    },
    {
      name: install_node_packages
      description: { en: "Install packages with pnpm in the persistent Node workspace ($HOME/.code_runner/node)." }
      parameters: [
        {
          name: packages
          description: { en: "Package names to install, separated by | (e.g. axios|lodash|@types/node)." }
          type: string
          required: true
        },
        {
          name: save_dev
          description: { en: "Whether to install as dev dependency (pnpm add -D)." }
          type: boolean
          required: false
        }
      ]
    },
    {
      name: install_python_packages
      description: { en: "Install Python packages in the persistent virtual environment (~/.code_runner/py) using pip." }
      parameters: [
        {
          name: packages
          description: { en: "Package names to install, separated by | (e.g. numpy|pydantic==2.*)." }
          type: string
          required: true
        },
        {
          name: upgrade
          description: { en: "Whether to upgrade already installed packages (equivalent to pip -U)." }
          type: boolean
          required: false
        }
      ]
    },
    {
      name: run_python
      description: { en: "Run custom Python scripts. Captures output from print()." }
      parameters: [
        {
          name: script
          description: { en: "Python script content to execute." }
          type: string
          required: true
        },
        {
          name: python_flags
          description: { en: "Python interpreter flags (default: empty). Examples: -O (optimize), -u (unbuffered)." }
          type: string
          required: false
        },
        {
          name: script_args
          description: { en: "Arguments passed to the Python script, separated by | (e.g. arg1|arg with space|--name=alice)." }
          type: string
          required: false
        }
      ]
    },
    {
      name: run_python_file
      description: { en: "Run a Python file. Captures output from print()." }
      parameters: [
        {
          name: file_path
          description: { en: "Path to the Python file." }
          type: string
          required: true
        },
        {
          name: python_flags
          description: { en: "Python interpreter flags (default: empty). Examples: -O (optimize), -u (unbuffered)." }
          type: string
          required: false
        },
        {
          name: script_args
          description: { en: "Arguments passed to the Python file, separated by | (e.g. arg1|arg with space|--name=alice)." }
          type: string
          required: false
        }
      ]
    },
    {
      name: run_ruby
      description: { en: "Run custom Ruby scripts." }
      parameters: [
        {
          name: script
          description: { en: "Ruby script content to execute." }
          type: string
          required: true
        },
        {
          name: ruby_flags
          description: { en: "Ruby interpreter flags (default: empty). Example: --jit." }
          type: string
          required: false
        }
      ]
    },
    {
      name: run_ruby_file
      description: { en: "Run a Ruby file." }
      parameters: [
        {
          name: file_path
          description: { en: "Path to the Ruby file." }
          type: string
          required: true
        },
        {
          name: ruby_flags
          description: { en: "Ruby interpreter flags (default: empty). Example: --jit." }
          type: string
          required: false
        }
      ]
    },
    {
      name: run_go
      description: { en: "Run custom Go code." }
      parameters: [
        {
          name: script
          description: { en: "Go source code to execute." }
          type: string
          required: true
        },
        {
          name: build_flags
          description: { en: "Go build flags (default: empty). Example: -ldflags='-s -w' (reduce binary size)." }
          type: string
          required: false
        }
      ]
    },
    {
      name: run_go_file
      description: { en: "Run a Go file." }
      parameters: [
        {
          name: file_path
          description: { en: "Path to the Go file." }
          type: string
          required: true
        },
        {
          name: build_flags
          description: { en: "Go build flags (default: empty). Example: -ldflags='-s -w' (reduce binary size)." }
          type: string
          required: false
        }
      ]
    },
    {
      name: run_rust
      description: { en: "Run custom Rust code." }
      parameters: [
        {
          name: script
          description: { en: "Rust source code to execute." }
          type: string
          required: true
        },
        {
          name: cargo_flags
          description: { en: "Cargo build flags (default: --release). Examples: empty string (debug), --release --features xxx." }
          type: string
          required: false
        }
      ]
    },
    {
      name: run_rust_file
      description: { en: "Run a Rust file." }
      parameters: [
        {
          name: file_path
          description: { en: "Path to the Rust file." }
          type: string
          required: true
        },
        {
          name: cargo_flags
          description: { en: "Cargo build flags (default: --release). Examples: empty string (debug), --release --features xxx." }
          type: string
          required: false
        }
      ]
    },
    {
      name: run_c
      description: { en: "Run custom C code." }
      parameters: [
        {
          name: script
          description: { en: "C source code to execute." }
          type: string
          required: true
        },
        {
          name: compile_flags
          description: { en: "Compile flags (default: -O3 -march=native -fopenmp). Examples: -O2, -O0 -g." }
          type: string
          required: false
        }
      ]
    },
    {
      name: run_c_file
      description: { en: "Run a C file." }
      parameters: [
        {
          name: file_path
          description: { en: "Path to the C file." }
          type: string
          required: true
        },
        {
          name: compile_flags
          description: { en: "Compile flags (default: -O3 -march=native -fopenmp). Examples: -O2, -O0 -g." }
          type: string
          required: false
        }
      ]
    },
    {
      name: run_cpp
      description: { en: "Run custom C++ code." }
      parameters: [
        {
          name: script
          description: { en: "C++ source code to execute." }
          type: string
          required: true
        },
        {
          name: compile_flags
          description: { en: "Compile flags (default: -O3 -march=native -fopenmp). Examples: -O2, -O0 -g." }
          type: string
          required: false
        }
      ]
    },
    {
      name: run_cpp_file
      description: { en: "Run a C++ file." }
      parameters: [
        {
          name: file_path
          description: { en: "Path to the C++ file." }
          type: string
          required: true
        },
        {
          name: compile_flags
          description: { en: "Compile flags (default: -O3 -march=native -fopenmp). Examples: -O2, -O0 -g." }
          type: string
          required: false
        }
      ]
    }
  ]
}*/
const codeRunner = (function () {
    const CARGO_MIRROR_ENV = 'export CARGO_REGISTRIES_CRATES_IO_REPLACE_WITH="ustc" && export CARGO_REGISTRIES_USTC_INDEX="https://mirrors.ustc.edu.cn/crates.io-index"';
    const CODE_RUNNER_HIDDEN_EXECUTOR_KEY = "code_runner_hidden_executor";
    const NODE_WORKSPACE_DIR = "$HOME/.code_runner/node";
    // Use a persistent hidden executor so commands share one login context without shell wrapping.
    async function executeTerminalCommand(command, timeoutMs) {
        const options = {
            executorKey: CODE_RUNNER_HIDDEN_EXECUTOR_KEY
        };
        if (timeoutMs !== undefined) {
            options.timeoutMs = timeoutMs;
        }
        return await Tools.System.terminal.hiddenExec(command, options);
    }
    // Ensure a persistent Python venv under ~/.code_runner/py and return python/pip paths
    async function ensurePersistentVenv() {
        const venvDir = "~/.code_runner/py";
        const pythonBin = `${venvDir}/bin/python`;
        const pipBin = `${venvDir}/bin/pip`;
        const exists = await executeTerminalCommand(`[ -x ${pythonBin} ] && echo OK || echo NO`);
        if (exists.output.includes("OK")) {
            return { pythonBin, pipBin };
        }
        const setup = await executeTerminalCommand(`python3 -m venv ${venvDir}`);
        if (setup.exitCode !== 0 || hasError(setup.output)) {
            throw new Error(`Failed to create the persistent venv: \n${setup.output}`);
        }
        return { pythonBin, pipBin };
    }
    // Install Python packages into the persistent venv using pip
    async function install_python_packages(params) {
        const raw = (params.packages || "").trim();
        const pkgs = raw
            .split("|")
            .map(s => s.trim())
            .filter(s => s.length > 0);
        if (!pkgs.length)
            throw new Error("Please provide the packages to install (separated by |)");
        const upgradeFlag = params.upgrade ? "-U" : "";
        const { pythonBin } = await ensurePersistentVenv();
        // Fallback: use python -m pip to avoid missing pip executable shims
        const r2 = await executeTerminalCommand(`${pythonBin} -m pip install ${upgradeFlag} ${pkgs.join(" ")}`.trim());
        if (r2.exitCode !== 0 || hasError(r2.output)) {
            throw new Error(`Dependency installation failed: \n${r2.output}`);
        }
        return `Installed with pip:\n${r2.output}`.trim();
    }
    async function ensureNodeAvailable() {
        const nodeCheckResult = await executeTerminalCommand("node --version");
        if (nodeCheckResult.exitCode !== 0 || hasError(nodeCheckResult.output)) {
            throw new Error("Node.js is not available; make sure Node.js is installed");
        }
    }
    async function ensurePersistentNodeWorkspace() {
        await ensureNodeAvailable();
        const createDirResult = await executeTerminalCommand(`mkdir -p ${NODE_WORKSPACE_DIR}`);
        if (createDirResult.exitCode !== 0 || hasError(createDirResult.output)) {
            throw new Error(`Failed to create the Node workspace: \n${createDirResult.output}`);
        }
        const hasPackageJson = await executeTerminalCommand(`[ -f ${NODE_WORKSPACE_DIR}/package.json ] && echo OK || echo NO`);
        if (!hasPackageJson.output.includes("OK")) {
            const initResult = await executeTerminalCommand(`cat <<'EOF' > ${NODE_WORKSPACE_DIR}/package.json
{
  "name": "code-runner-node-workspace",
  "private": true
}
EOF`);
            if (initResult.exitCode !== 0 || hasError(initResult.output)) {
                throw new Error(`Failed to initialise the Node workspace: \n${initResult.output}`);
            }
        }
        return { workspaceDir: NODE_WORKSPACE_DIR };
    }
    async function install_node_packages(params) {
        const raw = (params.packages || "").trim();
        const pkgs = raw
            .split("|")
            .map(s => s.trim())
            .filter(s => s.length > 0);
        if (!pkgs.length)
            throw new Error("Please provide the packages to install (separated by |)");
        const { workspaceDir } = await ensurePersistentNodeWorkspace();
        const saveFlag = params.save_dev ? "-D" : "--save";
        const packageArgs = pkgs.map(p => `'${escapeForShell(p)}'`).join(" ");
        const result = await executeTerminalCommand(`cd ${workspaceDir} && pnpm add ${saveFlag} ${packageArgs}`);
        if (result.exitCode !== 0 || hasError(result.output)) {
            throw new Error(`pnpm dependency installation failed: \n${result.output}`);
        }
        return `Installed with pnpm in ${workspaceDir}:\n${result.output}`.trim();
    }
    // Helper function to safely escape strings for shell commands
    function escapeForShell(str) {
        return str.replace(/'/g, "'\\''");
    }
    function buildPipeSeparatedShellArgs(raw) {
        if (!raw || raw.trim() === "") {
            return "";
        }
        return raw
            .split("|")
            .map(part => part.trim())
            .filter(part => part.length > 0)
            .map(part => `'${escapeForShell(part)}'`)
            .join(" ");
    }
    // Helper function to execute JavaScript code and capture logs/return value
    async function executeJavaScript(script) {
        const logs = [];
        // Create a proxy for the console object
        const consoleProxy = {
            log: (...args) => {
                const formattedArgs = args.map(arg => {
                    if (arg === null)
                        return 'null';
                    if (arg === undefined)
                        return 'undefined';
                    if (typeof arg === 'object') {
                        try {
                            return JSON.stringify(arg, null, 2);
                        }
                        catch (e) {
                            return arg.toString();
                        }
                    }
                    return arg.toString();
                });
                logs.push(formattedArgs.join(' '));
            },
            warn: (...args) => {
                const formattedArgs = args.map(arg => {
                    if (arg === null)
                        return 'null';
                    if (arg === undefined)
                        return 'undefined';
                    if (typeof arg === 'object') {
                        try {
                            return JSON.stringify(arg, null, 2);
                        }
                        catch (e) {
                            return arg.toString();
                        }
                    }
                    return arg.toString();
                });
                logs.push(`WARN: ${formattedArgs.join(' ')}`);
            },
            error: (...args) => {
                const formattedArgs = args.map(arg => {
                    if (arg === null)
                        return 'null';
                    if (arg === undefined)
                        return 'undefined';
                    if (typeof arg === 'object') {
                        try {
                            return JSON.stringify(arg, null, 2);
                        }
                        catch (e) {
                            return arg.toString();
                        }
                    }
                    return arg.toString();
                });
                logs.push(`ERROR: ${formattedArgs.join(' ')}`);
            },
        };
        try {
            // Use the Function constructor to create a new function in the global scope.
            // Pass the console proxy to it. This is safer than eval.
            const func = new Function('console', `
        // Wrap in an IIFE to handle return statements properly and avoid variable leakage.
        return (function(){
          "use strict";
          ${script}
        })();
      `);
            const returnValue = func(consoleProxy);
            let output = logs.join('\n');
            if (returnValue !== undefined) {
                if (output) {
                    output += '\n';
                }
                let formattedReturnValue;
                if (returnValue === null) {
                    formattedReturnValue = 'null';
                }
                else if (typeof returnValue === 'object') {
                    try {
                        formattedReturnValue = JSON.stringify(returnValue, null, 2);
                    }
                    catch (e) {
                        formattedReturnValue = returnValue.toString();
                    }
                }
                else {
                    formattedReturnValue = returnValue.toString();
                }
                output += `Return value: ${formattedReturnValue}`;
            }
            return output || "(No output from console.log or return value)";
        }
        catch (e) {
            const errorOutput = logs.join('\n');
            if (errorOutput) {
                throw new Error(`Script execution failed: ${e.message}\n\nLogs before error:\n${errorOutput}`);
            }
            else {
                throw new Error(`Script execution failed: ${e.message}`);
            }
        }
    }
    // Helper function to check for errors in command output when exit code is unreliable
    function hasError(output) {
        const errorPatterns = [
            "command not found",
            "No such file or directory",
            "error:",
            "Error:",
            "failed",
            "Failed",
            "unable",
            "Unable"
        ];
        const lowercasedOutput = output.toLowerCase();
        return errorPatterns.some(pattern => lowercasedOutput.includes(pattern));
    }
    async function main() {
        // Ensure /tmp exists
        await executeTerminalCommand("mkdir -p /tmp");
        const results = {
            javascript: await testJavaScript(),
            python: await testPython(),
            ruby: await testRuby(),
            go: await testGo(),
            rust: await testRust(),
            c: await testC(),
            cpp: await testCpp()
        };
        // Format results for display
        let summary = "Code runner self-test results:\nX\n";
        for (const [lang, result] of Object.entries(results)) {
            summary += `${lang}: ${result.success ? '✅ passed' : '❌ failed'} - ${result.message}\n`;
        }
        return summary;
    }
    // Test JavaScript execution
    async function testJavaScript() {
        try {
            // Test simple JS code
            const script = "console.log('JavaScript runs fine'); const testVar = 42; return 'test value: ' + testVar;";
            const result = await executeJavaScript(script);
            const expectedOutput = `JavaScript runs fine\nReturn value: "test value: 42"`;
            if (result !== expectedOutput) {
                return { success: false, message: `JavaScript runner self-test failed: expected "${expectedOutput}", got "${result}"` };
            }
            return { success: true, message: "JavaScript runner self-test passed" };
        }
        catch (error) {
            return { success: false, message: `JavaScript runner self-test failed: ${error.message}` };
        }
    }
    // Test Python execution  
    async function testPython() {
        try {
            // Check that Python is available
            const pythonCheckResult = await executeTerminalCommand("python3 --version");
            if (pythonCheckResult.exitCode !== 0 || hasError(pythonCheckResult.output)) {
                return { success: false, message: "Python is not available; make sure it is installed" };
            }
            // // Test simple Python code
            const script = "print('Python runs fine')";
            const tempPyFile = "/tmp/test_python.py";
            await executeTerminalCommand(`cat <<'EOF' > ${tempPyFile}\n${script}\nEOF`);
            const runResult = await executeTerminalCommand(`python3 ${tempPyFile}`);
            await executeTerminalCommand(`rm -f ${tempPyFile}`);
            if (runResult.exitCode !== 0 || hasError(runResult.output) || !runResult.output.includes("Python runs fine")) {
                return { success: false, message: `Python runner self-test failed: ${runResult.output}` };
            }
            return { success: true, message: "Python runner self-test passed" };
        }
        catch (error) {
            return { success: false, message: `Python runner self-test failed: ${error.message}` };
        }
    }
    // Test Ruby execution
    async function testRuby() {
        try {
            // Check that Ruby is available
            const rubyCheckResult = await executeTerminalCommand("ruby --version");
            if (rubyCheckResult.exitCode !== 0 || hasError(rubyCheckResult.output)) {
                return { success: false, message: "Ruby is not available; make sure it is installed" };
            }
            // // Test simple Ruby code
            const script = "puts 'Ruby runs fine'";
            const tempRbFile = "/tmp/test_ruby.rb";
            await executeTerminalCommand(`cat <<'EOF' > ${tempRbFile}\n${script}\nEOF`);
            const runResult = await executeTerminalCommand(`ruby ${tempRbFile}`);
            await executeTerminalCommand(`rm -f ${tempRbFile}`);
            if (runResult.exitCode !== 0 || hasError(runResult.output) || !runResult.output.includes("Ruby runs fine")) {
                return { success: false, message: `Ruby runner self-test failed: ${runResult.output}` };
            }
            return { success: true, message: "Ruby runner self-test passed" };
        }
        catch (error) {
            return { success: false, message: `Ruby runner self-test failed: ${error.message}` };
        }
    }
    // Test Go execution
    async function testGo() {
        try {
            // Check that Go is available
            const goCheckResult = await executeTerminalCommand("go version");
            if (goCheckResult.exitCode !== 0 || hasError(goCheckResult.output)) {
                return { success: false, message: "Go is not available; make sure it is installed" };
            }
            // // Test simple Go code
            const script = `
package main
import "fmt"
func main() {
  fmt.Println("Go runs fine")
}`;
            const tempGoDir = "/tmp/test_go_project";
            const tempGoFile = `${tempGoDir}/main.go`;
            const tempGoExec = `${tempGoDir}/main`;
            await executeTerminalCommand(`mkdir -p ${tempGoDir}`);
            await executeTerminalCommand(`cat <<'EOF' > ${tempGoFile}\n${script}\nEOF`);
            const compileResult = await executeTerminalCommand(`cd ${tempGoDir} && go build -o main main.go`);
            if (compileResult.exitCode !== 0 || hasError(compileResult.output)) {
                await executeTerminalCommand(`rm -rf ${tempGoDir}`);
                return { success: false, message: `Go compilation failed: ${compileResult.output}` };
            }
            const runResult = await executeTerminalCommand(tempGoExec);
            await executeTerminalCommand(`rm -rf ${tempGoDir}`);
            if (runResult.exitCode !== 0 || hasError(runResult.output) || !runResult.output.includes("Go runs fine")) {
                return { success: false, message: `Go execution failed: ${runResult.output}` };
            }
            return { success: true, message: "Go runner self-test passed" };
        }
        catch (error) {
            return { success: false, message: `Go runner self-test failed: ${error.message}` };
        }
    }
    // Check and configure the Rust toolchain
    async function ensureRustConfigured() {
        // Run inside a valid directory to avoid the "Could not locate working directory" error
        let rustCheckResult = await executeTerminalCommand("cd /tmp && rustc --version");
        if (rustCheckResult.exitCode === 0 && !hasError(rustCheckResult.output)) {
            return { success: true, message: "Rust toolchain is ready" };
        }
        // If no default toolchain is set, try to configure one
        if (rustCheckResult.output.includes("no default is configured")) {
            const setupResult = await executeTerminalCommand('export RUSTUP_DIST_SERVER="https://mirrors.ustc.edu.cn/rust-static" && export RUSTUP_UPDATE_ROOT="https://mirrors.ustc.edu.cn/rust-static/rustup" && rustup default stable');
            if (setupResult.exitCode !== 0 || hasError(setupResult.output)) {
                return { success: false, message: `'rustup default stable' failed:  ${setupResult.output}` };
            }
            // Check again
            rustCheckResult = await executeTerminalCommand("cd /tmp && rustc --version");
            if (rustCheckResult.exitCode === 0 && !hasError(rustCheckResult.output)) {
                return { success: true, message: "Rust toolchain was configured automatically" };
            }
        }
        return { success: false, message: `Rust toolchain check failed:  ${rustCheckResult.output}` };
    }
    // Test Rust execution
    async function testRust() {
        try {
            const rustConfig = await ensureRustConfigured();
            if (!rustConfig.success) {
                return { success: false, message: rustConfig.message };
            }
            // // Test simple Rust code
            const script = `
fn main() {
  println!("Rust runs fine");
}`;
            const tempRustDir = "/tmp/test_rust_project";
            const tempRustSrcDir = `${tempRustDir}/src`;
            const tempRustFile = `${tempRustSrcDir}/main.rs`;
            const cargoToml = `
[package]
name = "test_rust"
version = "0.1.0"
edition = "2021"
[dependencies]
`;
            await executeTerminalCommand(`mkdir -p ${tempRustSrcDir}`);
            await executeTerminalCommand(`cat <<'EOF' > ${tempRustDir}/Cargo.toml\n${cargoToml}\nEOF`);
            await executeTerminalCommand(`cat <<'EOF' > ${tempRustFile}\n${script}\nEOF`);
            // Run cargo inside a valid directory
            const compileResult = await executeTerminalCommand(`cd ${tempRustDir} && ${CARGO_MIRROR_ENV} && cargo build --release`);
            if (compileResult.exitCode !== 0 || hasError(compileResult.output)) {
                await executeTerminalCommand(`rm -rf ${tempRustDir}`);
                return { success: false, message: `Rust compilation failed: ${compileResult.output}` };
            }
            const execPath = `${tempRustDir}/target/release/test_rust`;
            const runResult = await executeTerminalCommand(execPath);
            await executeTerminalCommand(`rm -rf ${tempRustDir}`);
            if (runResult.exitCode !== 0 || hasError(runResult.output) || !runResult.output.includes("Rust runs fine")) {
                return { success: false, message: `Rust execution failed: ${runResult.output}` };
            }
            return { success: true, message: "Rust runner self-test passed" };
        }
        catch (error) {
            return { success: false, message: `Rust runner self-test failed: ${error.message}` };
        }
    }
    // Test C execution
    async function testC() {
        try {
            // Check that gcc is available
            const gccCheckResult = await executeTerminalCommand("gcc --version");
            if (gccCheckResult.exitCode !== 0 || hasError(gccCheckResult.output)) {
                return { success: false, message: "GCC is not available; make sure gcc is installed" };
            }
            // // Test simple C code
            const script = `
#include <stdio.h>
int main() {
  printf("C runs fine\\n");
  return 0;
}`;
            const tempCFile = "/tmp/test_c.c";
            const tempCExec = "/tmp/test_c";
            await executeTerminalCommand(`cat <<'EOF' > ${tempCFile}\n${script}\nEOF`);
            const compileResult = await executeTerminalCommand(`gcc -O3 -march=native -fopenmp ${tempCFile} -o ${tempCExec}`);
            if (compileResult.exitCode !== 0 || hasError(compileResult.output)) {
                await executeTerminalCommand(`rm -f ${tempCFile} ${tempCExec}`);
                return { success: false, message: `C compilation failed: ${compileResult.output}` };
            }
            const runResult = await executeTerminalCommand(tempCExec);
            await executeTerminalCommand(`rm -f ${tempCFile} ${tempCExec}`);
            if (runResult.exitCode !== 0 || hasError(runResult.output) || !runResult.output.includes("C runs fine")) {
                return { success: false, message: `C execution failed: ${runResult.output}` };
            }
            return { success: true, message: "C runner self-test passed" };
        }
        catch (error) {
            return { success: false, message: `C runner self-test failed: ${error.message}` };
        }
    }
    // Test C++ execution
    async function testCpp() {
        try {
            // Check that g++ is available
            const gppCheckResult = await executeTerminalCommand("g++ --version");
            if (gppCheckResult.exitCode !== 0 || hasError(gppCheckResult.output)) {
                return { success: false, message: "G++ is not available; make sure g++ is installed" };
            }
            // // Test simple C++ code
            const script = `
#include <iostream>
int main() {
  std::cout << "C++ runs fine" << std::endl;
  return 0;
}`;
            const tempCppFile = "/tmp/test_cpp.cpp";
            const tempCppExec = "/tmp/test_cpp";
            await executeTerminalCommand(`cat <<'EOF' > ${tempCppFile}\n${script}\nEOF`);
            const compileResult = await executeTerminalCommand(`g++ -O3 -march=native -fopenmp ${tempCppFile} -o ${tempCppExec}`);
            if (compileResult.exitCode !== 0 || hasError(compileResult.output)) {
                await executeTerminalCommand(`rm -f ${tempCppFile} ${tempCppExec}`);
                return { success: false, message: `C++ compilation failed: ${compileResult.output}` };
            }
            const runResult = await executeTerminalCommand(tempCppExec);
            await executeTerminalCommand(`rm -f ${tempCppFile} ${tempCppExec}`);
            if (runResult.exitCode !== 0 || hasError(runResult.output) || !runResult.output.includes("C++ runs fine")) {
                return { success: false, message: `C++ execution failed: ${runResult.output}` };
            }
            return { success: true, message: "C++ runner self-test passed" };
        }
        catch (error) {
            return { success: false, message: `C++ runner self-test failed: ${error.message}` };
        }
    }
    async function run_javascript_es5(params) {
        const script = params.script;
        if (!script || script.trim() === "") {
            throw new Error("Please provide the script content to run");
        }
        return executeJavaScript(script);
    }
    async function run_javascript_file(params) {
        const filePath = params.file_path;
        if (!filePath || filePath.trim() === "") {
            throw new Error("Please provide the path to the JavaScript file");
        }
        const fileResult = await Tools.Files.read(filePath);
        if (!fileResult || !fileResult.content) {
            throw new Error(`Cannot read the file: ${filePath}`);
        }
        return executeJavaScript(fileResult.content);
    }
    async function run_javascript_node(params) {
        const script = params.script;
        if (!script || script.trim() === "") {
            throw new Error("Please provide the JavaScript script content to run");
        }
        const { workspaceDir } = await ensurePersistentNodeWorkspace();
        const nodeFlags = params.node_flags || "";
        const tempFileName = `temp_script_node_${Date.now()}.js`;
        const tempFilePath = `${workspaceDir}/${tempFileName}`;
        try {
            await executeTerminalCommand(`cat <<'EOF' > ${tempFilePath}\n${script}\nEOF`);
            const result = await executeTerminalCommand(`cd ${workspaceDir} && NODE_PATH=${workspaceDir}/node_modules node ${nodeFlags} ${tempFileName}`.trim());
            if (result.exitCode === 0 && !hasError(result.output)) {
                return result.output.trim();
            }
            else {
                throw new Error(`JavaScript (Node.js) script execution failed:\n${result.output}`);
            }
        }
        finally {
            await executeTerminalCommand(`rm -f ${tempFilePath}`).catch(err => console.error(`Failed to delete the temp file: ${err.message}`));
        }
    }
    async function run_javascript_node_file(params) {
        const filePath = params.file_path;
        if (!filePath || filePath.trim() === "") {
            throw new Error("Please provide the path to the JavaScript file");
        }
        const { workspaceDir } = await ensurePersistentNodeWorkspace();
        const escapedPath = escapeForShell(filePath);
        const fileExistsResult = await executeTerminalCommand(`test -f '${escapedPath}'`);
        if (fileExistsResult.exitCode !== 0 || hasError(fileExistsResult.output)) {
            throw new Error(`JavaScript file does not exist or the path is wrong: ${filePath}`);
        }
        const nodeFlags = params.node_flags || "";
        const result = await executeTerminalCommand(`cd ${workspaceDir} && NODE_PATH=${workspaceDir}/node_modules node ${nodeFlags} '${escapedPath}'`.trim());
        if (result.exitCode === 0 && !hasError(result.output)) {
            return result.output.trim();
        }
        else {
            throw new Error(`JavaScript (Node.js) file execution failed:\n${result.output}`);
        }
    }
    async function run_python(params) {
        const script = params.script;
        if (!script || script.trim() === "") {
            throw new Error("Please provide the Python script content to run");
        }
        // Use persistent venv interpreter
        const { pythonBin } = await ensurePersistentVenv();
        const pythonFlags = params.python_flags || "";
        const scriptArgs = buildPipeSeparatedShellArgs(params.script_args);
        const tempFilePath = "/tmp/temp_script.py";
        const escapedTempFilePath = escapeForShell(tempFilePath);
        try {
            await executeTerminalCommand(`cat <<'EOF' > ${tempFilePath}\n${script}\nEOF`);
            const result = await executeTerminalCommand(`${pythonBin} ${pythonFlags} '${escapedTempFilePath}' ${scriptArgs}`.trim());
            if (result.exitCode === 0 && !hasError(result.output)) {
                return result.output.trim();
            }
            else {
                throw new Error(`Python script execution failed:\n${result.output}`);
            }
        }
        finally {
            await executeTerminalCommand(`rm -f ${tempFilePath}`).catch(err => console.error(`Failed to delete the temp file: ${err.message}`));
        }
    }
    async function run_python_file(params) {
        const filePath = params.file_path;
        if (!filePath || filePath.trim() === "") {
            throw new Error("Please provide the path to the Python file");
        }
        const escapedPath = escapeForShell(filePath);
        const fileExistsResult = await executeTerminalCommand(`test -f '${escapedPath}'`);
        if (fileExistsResult.exitCode !== 0 || hasError(fileExistsResult.output)) {
            throw new Error(`Python file does not exist or the path is wrong: ${filePath}`);
        }
        // Use persistent venv interpreter
        const { pythonBin } = await ensurePersistentVenv();
        const pythonFlags = params.python_flags || "";
        const scriptArgs = buildPipeSeparatedShellArgs(params.script_args);
        const result = await executeTerminalCommand(`${pythonBin} ${pythonFlags} '${escapedPath}' ${scriptArgs}`.trim());
        if (result.exitCode === 0 && !hasError(result.output)) {
            return result.output.trim();
        }
        else {
            throw new Error(`Python file execution failed:\n${result.output}`);
        }
    }
    async function run_ruby(params) {
        const script = params.script;
        if (!script || script.trim() === "") {
            throw new Error("Please provide the Ruby script content to run");
        }
        const rubyFlags = params.ruby_flags || "";
        const tempFilePath = "/tmp/temp_script.rb";
        try {
            await executeTerminalCommand(`cat <<'EOF' > ${tempFilePath}\n${script}\nEOF`);
            const result = await executeTerminalCommand(`ruby ${rubyFlags} ${tempFilePath}`);
            if (result.exitCode === 0 && !hasError(result.output)) {
                return result.output.trim();
            }
            else {
                throw new Error(`Ruby script execution failed:\n${result.output}`);
            }
        }
        finally {
            await executeTerminalCommand(`rm -f ${tempFilePath}`).catch(err => console.error(`Failed to delete the temp file: ${err.message}`));
        }
    }
    async function run_ruby_file(params) {
        const filePath = params.file_path;
        if (!filePath || filePath.trim() === "") {
            throw new Error("Please provide the path to the Ruby file");
        }
        const fileExistsResult = await executeTerminalCommand(`test -f ${filePath}`);
        if (fileExistsResult.exitCode !== 0 || hasError(fileExistsResult.output)) {
            throw new Error(`Ruby file does not exist or the path is wrong: ${filePath}`);
        }
        const rubyFlags = params.ruby_flags || "";
        const result = await executeTerminalCommand(`ruby ${rubyFlags} ${filePath}`);
        if (result.exitCode === 0 && !hasError(result.output)) {
            return result.output.trim();
        }
        else {
            throw new Error(`Ruby file execution failed:\n${result.output}`);
        }
    }
    async function run_go(params) {
        const script = params.script;
        if (!script || script.trim() === "") {
            throw new Error("Please provide the Go code to run");
        }
        const buildFlags = params.build_flags || "";
        const tempDirPath = "/tmp/temp_go";
        const tempFilePath = `${tempDirPath}/main.go`;
        try {
            await executeTerminalCommand(`mkdir -p ${tempDirPath}`);
            await executeTerminalCommand(`cat <<'EOF' > ${tempFilePath}\n${script}\nEOF`);
            const compileResult = await executeTerminalCommand(`cd ${tempDirPath} && go build ${buildFlags} -o main main.go`);
            if (compileResult.exitCode !== 0 || hasError(compileResult.output)) {
                throw new Error(`Go code compilation failed:\n${compileResult.output}`);
            }
            const result = await executeTerminalCommand(`${tempDirPath}/main`);
            if (result.exitCode === 0 && !hasError(result.output)) {
                return result.output.trim();
            }
            else {
                throw new Error(`Go code execution failed:\n${result.output}`);
            }
        }
        finally {
            await executeTerminalCommand(`rm -rf ${tempDirPath}`).catch(err => console.error(`Failed to delete the temp directory: ${err.message}`));
        }
    }
    async function run_go_file(params) {
        const filePath = params.file_path;
        if (!filePath || filePath.trim() === "") {
            throw new Error("Please provide the path to the Go file");
        }
        const fileExistsResult = await executeTerminalCommand(`test -f ${filePath}`);
        if (fileExistsResult.exitCode !== 0 || hasError(fileExistsResult.output)) {
            throw new Error(`Go file does not exist or the path is wrong: ${filePath}`);
        }
        const buildFlags = params.build_flags || "";
        const tempExecPath = "/tmp/temp_go_exec";
        try {
            const compileResult = await executeTerminalCommand(`go build ${buildFlags} -o ${tempExecPath} ${filePath}`);
            if (compileResult.exitCode !== 0 || hasError(compileResult.output)) {
                throw new Error(`Go file compilation failed:\n${compileResult.output}`);
            }
            const result = await executeTerminalCommand(tempExecPath);
            if (result.exitCode === 0 && !hasError(result.output)) {
                return result.output.trim();
            }
            else {
                throw new Error(`Go file execution failed:\n${result.output}`);
            }
        }
        finally {
            await executeTerminalCommand(`rm -f ${tempExecPath}`).catch(err => console.error(`Failed to delete the temp file: ${err.message}`));
        }
    }
    async function run_rust(params) {
        const script = params.script;
        if (!script || script.trim() === "") {
            throw new Error("Please provide the Rust code to run");
        }
        const rustConfig = await ensureRustConfigured();
        if (!rustConfig.success) {
            throw new Error(rustConfig.message);
        }
        const cargoFlags = params.cargo_flags || "--release";
        const buildMode = cargoFlags.includes("--release") ? "release" : "debug";
        const tempDirPath = "/tmp/temp_rust_project";
        try {
            const cargoToml = `
[package]
name = "temp_rust_script"
version = "0.1.0"
edition = "2021"

[dependencies]
      `;
            await executeTerminalCommand(`mkdir -p ${tempDirPath}/src`, 10000);
            await executeTerminalCommand(`cat <<'EOF' > ${tempDirPath}/Cargo.toml\n${cargoToml}\nEOF`);
            await executeTerminalCommand(`cat <<'EOF' > ${tempDirPath}/src/main.rs\n${script}\nEOF`);
            const compileResult = await executeTerminalCommand(`cd ${tempDirPath} && ${CARGO_MIRROR_ENV} && cargo build ${cargoFlags}`);
            if (compileResult.exitCode !== 0 || hasError(compileResult.output)) {
                throw new Error(`Rust code compilation failed:\n${compileResult.output}`);
            }
            const execPath = `${tempDirPath}/target/${buildMode}/temp_rust_script`;
            const result = await executeTerminalCommand(execPath, 30000);
            if (result.exitCode === 0 && !hasError(result.output)) {
                return result.output.trim();
            }
            else {
                throw new Error(`Rust code execution failed:\n${result.output}`);
            }
        }
        finally {
            await executeTerminalCommand(`rm -rf ${tempDirPath}`).catch(err => console.error(`Failed to delete the temp directory: ${err.message}`));
        }
    }
    async function run_rust_file(params) {
        const filePath = params.file_path;
        if (!filePath || filePath.trim() === "") {
            throw new Error("Please provide the path to the Rust file");
        }
        const fileExistsResult = await executeTerminalCommand(`test -f ${filePath}`);
        if (fileExistsResult.exitCode !== 0 || hasError(fileExistsResult.output)) {
            throw new Error(`Rust file does not exist or the path is wrong: ${filePath}`);
        }
        const rustConfig = await ensureRustConfigured();
        if (!rustConfig.success) {
            throw new Error(rustConfig.message);
        }
        const cargoFlags = params.cargo_flags || "--release";
        const buildMode = cargoFlags.includes("--release") ? "release" : "debug";
        const tempDirPath = "/tmp/temp_rust_project";
        try {
            const cargoToml = `
[package]
name = "temp_rust_script"
version = "0.1.0"
edition = "2021"

[dependencies]
      `;
            await executeTerminalCommand(`mkdir -p ${tempDirPath}/src`, 10000);
            await executeTerminalCommand(`cat <<'EOF' > ${tempDirPath}/Cargo.toml\n${cargoToml}\nEOF`);
            const readResult = await executeTerminalCommand(`cat ${filePath}`);
            if (readResult.exitCode !== 0 || hasError(readResult.output)) {
                throw new Error(`Cannot read the file: ${filePath}`);
            }
            const fileContent = readResult.output;
            await executeTerminalCommand(`cat <<'EOF' > ${tempDirPath}/src/main.rs\n${fileContent}\nEOF`);
            const compileResult = await executeTerminalCommand(`cd ${tempDirPath} && ${CARGO_MIRROR_ENV} && cargo build ${cargoFlags}`);
            if (compileResult.exitCode !== 0 || hasError(compileResult.output)) {
                throw new Error(`Rust file compilation failed:\n${compileResult.output}`);
            }
            const execPath = `${tempDirPath}/target/${buildMode}/temp_rust_script`;
            const result = await executeTerminalCommand(execPath, 30000);
            if (result.exitCode === 0 && !hasError(result.output)) {
                return result.output.trim();
            }
            else {
                throw new Error(`Rust project execution failed:\n${result.output}`);
            }
        }
        finally {
            await executeTerminalCommand(`rm -rf ${tempDirPath}`).catch(err => console.error(`Failed to delete the temp directory: ${err.message}`));
        }
    }
    async function run_c(params) {
        const script = params.script;
        if (!script || script.trim() === "") {
            throw new Error("Please provide the C code to run");
        }
        const compileFlags = params.compile_flags || "-O3 -march=native -fopenmp";
        const tempFilePath = "/tmp/temp_script.c";
        const tempExecPath = "/tmp/temp_script_c_exec";
        try {
            await executeTerminalCommand(`cat <<'EOF' > ${tempFilePath}\n${script}\nEOF`);
            const compileResult = await executeTerminalCommand(`gcc ${compileFlags} ${tempFilePath} -o ${tempExecPath}`);
            if (compileResult.exitCode !== 0 || hasError(compileResult.output)) {
                throw new Error(`C code compilation failed:\n${compileResult.output}`);
            }
            const result = await executeTerminalCommand(tempExecPath);
            if (result.exitCode === 0 && !hasError(result.output)) {
                return result.output.trim();
            }
            else {
                throw new Error(`C code execution failed:\n${result.output}`);
            }
        }
        finally {
            await executeTerminalCommand(`rm -f ${tempFilePath} ${tempExecPath}`).catch(err => console.error(`Failed to delete the temp file: ${err.message}`));
        }
    }
    async function run_c_file(params) {
        const filePath = params.file_path;
        if (!filePath || filePath.trim() === "") {
            throw new Error("Please provide the path to the C file");
        }
        const fileExistsResult = await executeTerminalCommand(`test -f ${filePath}`);
        if (fileExistsResult.exitCode !== 0 || hasError(fileExistsResult.output)) {
            throw new Error(`C file does not exist or the path is wrong: ${filePath}`);
        }
        const compileFlags = params.compile_flags || "-O3 -march=native -fopenmp";
        const tempExecPath = "/tmp/temp_c_exec";
        try {
            const compileResult = await executeTerminalCommand(`gcc ${compileFlags} ${filePath} -o ${tempExecPath}`);
            if (compileResult.exitCode !== 0 || hasError(compileResult.output)) {
                throw new Error(`C file compilation failed:\n${compileResult.output}`);
            }
            const result = await executeTerminalCommand(tempExecPath);
            if (result.exitCode === 0 && !hasError(result.output)) {
                return result.output.trim();
            }
            else {
                throw new Error(`C file execution failed:\n${result.output}`);
            }
        }
        finally {
            await executeTerminalCommand(`rm -f ${tempExecPath}`).catch(err => console.error(`Failed to delete the temp file: ${err.message}`));
        }
    }
    async function run_cpp(params) {
        const script = params.script;
        if (!script || script.trim() === "") {
            throw new Error("Please provide the C++ code to run");
        }
        const compileFlags = params.compile_flags || "-O3 -march=native -fopenmp";
        const tempFilePath = "/tmp/temp_script.cpp";
        const tempExecPath = "/tmp/temp_script_cpp_exec";
        try {
            await executeTerminalCommand(`cat <<'EOF' > ${tempFilePath}\n${script}\nEOF`);
            const compileResult = await executeTerminalCommand(`g++ ${compileFlags} ${tempFilePath} -o ${tempExecPath}`);
            if (compileResult.exitCode !== 0 || hasError(compileResult.output)) {
                throw new Error(`C++ code compilation failed:\n${compileResult.output}`);
            }
            const result = await executeTerminalCommand(tempExecPath);
            if (result.exitCode === 0 && !hasError(result.output)) {
                return result.output.trim();
            }
            else {
                throw new Error(`C++ code execution failed:\n${result.output}`);
            }
        }
        finally {
            await executeTerminalCommand(`rm -f ${tempFilePath} ${tempExecPath}`).catch(err => console.error(`Failed to delete the temp file: ${err.message}`));
        }
    }
    async function run_cpp_file(params) {
        const filePath = params.file_path;
        if (!filePath || filePath.trim() === "") {
            throw new Error("Please provide the path to the C++ file");
        }
        const fileExistsResult = await executeTerminalCommand(`test -f ${filePath}`);
        if (fileExistsResult.exitCode !== 0 || hasError(fileExistsResult.output)) {
            throw new Error(`C++ file does not exist or the path is wrong: ${filePath}`);
        }
        const compileFlags = params.compile_flags || "-O3 -march=native -fopenmp";
        const tempExecPath = "/tmp/temp_cpp_exec";
        try {
            const compileResult = await executeTerminalCommand(`g++ ${compileFlags} ${filePath} -o ${tempExecPath}`);
            if (compileResult.exitCode !== 0 || hasError(compileResult.output)) {
                throw new Error(`C++ file compilation failed:\n${compileResult.output}`);
            }
            const result = await executeTerminalCommand(tempExecPath);
            if (result.exitCode === 0 && !hasError(result.output)) {
                return result.output.trim();
            }
            else {
                throw new Error(`C++ file execution failed:\n${result.output}`);
            }
        }
        finally {
            await executeTerminalCommand(`rm -f ${tempExecPath}`).catch(err => console.error(`Failed to delete the temp file: ${err.message}`));
        }
    }
    function wrap(func) {
        return async (params) => {
            try {
                const result = await func(params);
                complete({
                    success: true,
                    data: result,
                });
            }
            catch (error) {
                complete({
                    success: false,
                    message: error.message,
                    error_stack: error.stack,
                });
            }
        };
    }
    return {
        main,
        run_javascript_es5,
        run_javascript_file,
        run_javascript_node,
        run_javascript_node_file,
        install_node_packages,
        install_python_packages,
        run_python,
        run_python_file,
        run_ruby,
        run_ruby_file,
        run_go,
        run_go_file,
        run_rust,
        run_rust_file,
        run_c,
        run_c_file,
        run_cpp,
        run_cpp_file,
        wrap
    };
})();
// Export one by one
exports.main = codeRunner.wrap(codeRunner.main);
exports.run_javascript_es5 = codeRunner.wrap(codeRunner.run_javascript_es5);
exports.run_javascript_file = codeRunner.wrap(codeRunner.run_javascript_file);
exports.run_javascript_node = codeRunner.wrap(codeRunner.run_javascript_node);
exports.run_javascript_node_file = codeRunner.wrap(codeRunner.run_javascript_node_file);
exports.install_node_packages = codeRunner.wrap(codeRunner.install_node_packages);
exports.install_python_packages = codeRunner.wrap(codeRunner.install_python_packages);
exports.run_python = codeRunner.wrap(codeRunner.run_python);
exports.run_python_file = codeRunner.wrap(codeRunner.run_python_file);
exports.run_ruby = codeRunner.wrap(codeRunner.run_ruby);
exports.run_ruby_file = codeRunner.wrap(codeRunner.run_ruby_file);
exports.run_go = codeRunner.wrap(codeRunner.run_go);
exports.run_go_file = codeRunner.wrap(codeRunner.run_go_file);
exports.run_rust = codeRunner.wrap(codeRunner.run_rust);
exports.run_rust_file = codeRunner.wrap(codeRunner.run_rust_file);
exports.run_c = codeRunner.wrap(codeRunner.run_c);
exports.run_c_file = codeRunner.wrap(codeRunner.run_c_file);
exports.run_cpp = codeRunner.wrap(codeRunner.run_cpp);
exports.run_cpp_file = codeRunner.wrap(codeRunner.run_cpp_file);

/*
    Welcome to the ultimate TypeScript/JavaScript AI tool development tutorial (v2.0, detailed)
    ====================================================================

    This tutorial is written for beginners, especially developers who already know another
    scripting language (Python, for example) but are new to TypeScript/JavaScript. We start with
    the most basic syntax and build, step by step, a complete and well-structured AI tool, while
    explaining the "why" behind every decision.
*/


// =================================================================
// Part 0: A Note on the Environment
// =================================================================
/*
    Before we start, you need to know that your code does not run in a vacuum. It runs inside a
    special sandbox environment that provides a number of globals up front. The most important
    ones are:

    1. `complete(result: object)`:
       - This is the ONLY channel between your tool and the AI system.
       - When your tool finishes, whether it succeeded or failed, you must call this function to
         report the result.
       - The AI decides what to do next based on the object you pass in.

    2. `exports`:
       - A special object that acts as the public interface of your file.
       - You attach your tool functions to `exports` so the AI can find and call them.
       - Example: `exports.myToolName = myToolFunction;`

    3. `Tools`:
       - A built-in toolkit with many practical helpers: file I/O, network requests, system
         commands and more.
       - This tutorial uses `Tools.System.sleep()` to demonstrate asynchronous work.

    Everything in this tutorial lives in a single TypeScript file (.ts). TypeScript is a superset
    of JavaScript that adds a type system, which helps us write code that is sturdier and less
    error-prone.
*/


// =================================================================
// Part 1: A Fast Introduction to Core JavaScript / TypeScript Syntax
// =================================================================
/*
    This part covers the JS/TS syntax you need to write AI tools, with a code example for every
    concept.
*/

// --- 1.1 Variables ---
/*
    - `const` (constant): declares a value that will never be reassigned. This is the preferred
      form because it makes code more predictable.
    - `let` (variable): declares a value that may change later.
*/
function variable_example() {
    const toolName = "My Greeter Tool"; // once set, toolName cannot be reassigned
    let executionCount = 0;           // the value of executionCount can change
    console.log(`Tool name: ${toolName}`);

    executionCount = executionCount + 1;
    console.log(`This is execution number ${executionCount}.`);

    // The next line would fail at runtime, because toolName is a constant
    // toolName = "New Name";
}
// variable_example(); // uncomment to try these functions locally


// --- 1.2 Data Types ---
/*
    TypeScript forces us to think about the type of every value, which removes a large class of
    runtime errors.
    - `string`: text.
    - `number`: a number (integer or floating point).
    - `boolean`: `true` or `false`.
    - `object`: a collection of key/value pairs, similar to a Python dict.
    - `array`: an ordered list of values, similar to a Python list.
    - `any`: an escape hatch meaning "any type at all". Avoid it when you can, because it cancels
      most of the benefits TypeScript gives you.
*/
function data_types_example() {
    // We can annotate the type of a variable explicitly
    const userName: string = "Alice";
    const userAge: number = 30;
    const isActive: boolean = true;

    // An object type annotation describes the "shape" of an object
    const userInfo: { name: string; age: number; premium: boolean } = {
        name: "Bob",
        age: 25,
        premium: false
    };
    console.log(`${userInfo.name} is ${userInfo.age} years old`);

    // An array type annotation: `string[]` means "an array that only contains strings"
    const permissions: string[] = ["read", "write", "execute"];
    console.log(`The user's first permission is: ${permissions[0]}`);

    // Iterate over an array
    permissions.forEach(permission => {
        console.log(`Permission: ${permission}`);
    });
}
// data_types_example();


// --- 1.3 Functions and Async Operations ---
/*
    - `async function`: the standard way to define an AI tool function. The `async` keyword marks
      a function whose body may contain operations that need to be "awaited".
    - `await`: only valid inside an `async` function. It pauses the function until the
      asynchronous operation that follows (usually a `Promise`) settles, then returns its value.
    - `Promise<T>`: represents the eventual result of an asynchronous operation. The return value of
      an `async` function is always a `Promise`.
      For example, `Promise<string>` means the async function eventually yields a string.
*/
async function async_function_example(name: string): Promise<string> {
    console.log(`Starting to send a greeting to ${name}...`);

    // `await` pauses here until Tools.System.sleep(1500) finishes.
    // This simulates a 1.5 second network request or file operation.
    await Tools.System.sleep(1500);

    const greetingMessage = `Hello, ${name}! Your async greeting has been delivered.`;
    console.log(greetingMessage);

    // Whatever an async function returns is wrapped in a Promise
    return greetingMessage;
}
// async_function_example("Charlie");


// --- 1.4 Error Handling ---
/*
    - `try...catch`: the standard way to deal with possible failures, and essential for a robust
      tool.
    - `throw new Error(...)`: when a function cannot continue, throw an error to abort the current
      `try` block; the matching `catch` block receives it.
*/
function error_handling_example(input: any) {
    try {
        console.log("Trying to process the input...");

        // Step 1: check that the input is a non-empty string
        if (typeof input !== 'string' || input.trim() === '') {
            // If the check fails, throw an error object
            throw new Error("The input must be a non-empty string.");
        }

        // Step 2: reaching this line means nothing went wrong
        console.log(`Input is valid, contents: "${input}"`);
        return { success: true, data: input };

    } catch (error) {
        // Step 3: if anything inside the `try` block throws, execution jumps straight here
        console.error("Something went wrong!");
        console.error(`Error details: ${error.message}`); // error.message holds the text we threw

        // In a real tool this is where we would call complete() to report the failure
        return { success: false, message: error.message };
    }
}
// error_handling_example("This is a valid input");
// error_handling_example(""); // this one triggers an error
// error_handling_example(123); // this one triggers an error too


// =================================================================
// Part 2: What an AI Tool Really Is, and the `complete()` Function
// =================================================================
/*
    As mentioned above, an AI tool is just a function that talks to the AI system through
    `complete()`. Below is the smallest complete example of a well-formed AI tool, with comments
    on the key parts.
*/
async function simple_greeter_tool(params: { user_name: string }) {
    // A typical tool function always wraps its work in one big try...catch
    try {
        // 1. Destructure the values we need from the parameters the AI sent
        const { user_name } = params;

        // 2. Validate the input: never trust what arrives
        if (!user_name) {
            throw new Error("Parameter 'user_name' is missing, cannot build a greeting.");
        }

        // 3. Run the core business logic
        const greeting = `Hello, ${user_name}! Welcome to the world of AI tools.`;

        // 4. Call complete() to report success
        //    - success: true means the tool finished its job.
        //    - data: holds the result — this is what the AI cares about most.
        complete({
            success: true,
            data: greeting
        });

    } catch (error) {
        // 5. Anything that throws inside the try block (validation or business logic) lands here
        console.error("simple_greeter_tool failed:", error);

        // 6. Call complete() to report the failure
        //    - success: false tells the AI the task failed.
        //    - message: a clear error message that helps the AI understand why.
        complete({
            success: false,
            message: `Tool execution failed: ${error.message}`
        });
    }
}


// =================================================================
// Part 3: Metadata and Function Exports — the Bridge Between AI and Code
// =================================================================
/*
    Our tool function is written, but how does the AI know it exists, what it does and how to call
    it? That takes two things:
    1. `METADATA`: the instruction manual for the tool package.
    2. `exports`: registering the tool functions with the system.

    --- 3.1 METADATA in detail ---
    The ` METADATA ... ` comment block at the top of the file is that manual; the AI parses it when
    the package loads.
    - `name`: (string) the unique ID of the tool package.
    - `description`: (string) a detailed description of the whole package.
    - `tools`: (array) every tool available in this file.
      - `name`: (string) the function name of a single tool. It MUST match the name used later in
        `exports` exactly.
      - `description`: (string) a clear description of what the tool does. The AI uses it to decide
        when to call the tool.
      - `parameters`: (array) the parameters the tool needs.
        - `name`: (string) the parameter name.
        - `description`: (string) what the parameter is for.
        - `type`: (string) the parameter type (e.g. 'string', 'number', 'boolean').
        - `required`: (boolean) whether the parameter is mandatory.
*/

/* METADATA
{
    "name": "greeter_tool_v2",

    "display_name": {
        "en": "Greeting Tool V2"
    },
    "description": { "en": "A tutorial tool package that demonstrates multiple greeting methods." },
    "category": "Utility",
    "tools": [
        {
            "name": "greet",
            "description": { "en": "Send a standard greeting to a specified person." },
            "parameters": [
                {
                    "name": "user_name",
                    "description": { "en": "Name of the person to greet." },
                    "type": "string",
                    "required": true
                }
            ]
        },
        {
            "name": "system_inspector",
            "description": { "en": "Get device summary information and find files matching a pattern under the user's HOME directory." },
            "parameters": [
                {
                    "name": "search_pattern",
                    "description": { "en": "Glob pattern for file search, e.g. '*.txt' or 'documents/*.pdf'." },
                    "type": "string",
                    "required": true
                }
            ]
        }
    ]
}*/

// --- 3.2 exports in detail ---
/*
    `exports` is an empty object waiting for you to fill it in.
    You must assign your tool function to a property of `exports`, and the property name must match
    the tool `name` declared in `METADATA` exactly. Only then can the AI connect the manual with the
    real implementation.

    `exports.greet = simple_greeter_tool;`

    That line means "when the AI wants to call the tool named 'greet', run the
    `simple_greeter_tool` function". We export everything at the end of the tutorial instead, so
    this line stays commented out for now.
*/


// =================================================================
// Part 4: The IIFE Pattern — Isolate Scope, Avoid Collisions
// =================================================================
/*
    As a project grows you may define many helper functions and variables. If they all sit at the
    top level of the file, they can easily collide with other tools or system libraries.
    The IIFE (Immediately Invoked Function Expression) is the classic JavaScript answer to this.

    It looks like `(function() { ... })();`
    - `(function() { ... })` defines an anonymous function.
    - The trailing `()` invokes that function immediately.

    The benefit is a private scope: anything declared inside the IIFE is invisible outside, so the
    global namespace stays clean. You can expose selected functions through a `return` statement.
*/

// Refactor our greeting tool with the IIFE pattern
const greeterToolBox = (function () {
    // --- private scope starts here ---

    // `version` and `logWithTimestamp` are unreachable from outside the IIFE: they are our
    // internal implementation details.
    const version = "2.0";

    function logWithTimestamp(message: string) {
        const timestamp = new Date().toLocaleTimeString();
        console.log(`[${timestamp}][v${version}] ${message}`);
    }

    // This holds the real business logic
    async function performGreeting(params: { user_name: string }) {
        try {
            logWithTimestamp(`Starting the greeting tool, params: ${JSON.stringify(params)}`);
            const { user_name } = params;
            if (!user_name) {
                throw new Error("Parameter 'user_name' is missing.");
            }
            const greeting = `Hello, ${user_name}! (from the IIFE pattern, v${version})`;
            complete({ success: true, data: greeting });
        } catch (error) {
            logWithTimestamp(`Greeting tool failed: ${error.message}`);
            complete({ success: false, message: error.message });
        }
    }

    // --- public interface ---
    // Returning an object exposes `performGreeting` under the name `greet`.
    return {
        greet: performGreeting
        // More tools can be exposed here: anotherTool: someInternalFunction
    };

})(); // note that the function runs immediately

// The IIFE has now finished and `greeterToolBox` holds the returned object, so we could export it
// like this:
// `exports.greet = greeterToolBox.greet;`


// =================================================================
// Part 5: The Wrapper Pattern — the Final Form
// =================================================================
/*
    Look back at the code above: even with the IIFE, `performGreeting` still repeats the same
    `try/catch` and `complete()` boilerplate. In software engineering, duplicated boilerplate is a
    maintenance nightmare.

    A `wrapper` function ends that repetition. Its job is precise:
    1. Take a "core business logic function" as input.
    2. Build the `try/catch` safety net around it.
    3. Call the core function and await its result.
    4. Call `complete()` itself, with a standard shape, whether the call succeeded or failed.

    Your tool functions then become pure: they only care about their input, the business operation
    and their output (through `return` and `throw`), and never touch `try/catch` or `complete`.
*/

// --- the final, recommended development pattern ---

const finalTool = (function () {

    // 1. Define the generic wrapper.
    //    It receives a core logic function and the parameters that function needs.
    async function wrap(coreFunction: (params: any) => Promise<any>, params: any) {
        try {
            // Run the core logic and await its completion
            const result = await coreFunction(params);

            // The core logic returned, so the wrapper reports a standard success object
            complete({
                success: true,
                message: "Tool executed successfully.",
                data: result // the core function's return value goes into data
            });

        } catch (error: any) {
            console.error(`Error caught while running tool [${coreFunction.name}]:`, error);

            // The core logic threw, so the wrapper reports a standard failure object
            complete({
                success: false,
                message: `Error: ${error.message}`, // the error text goes into message
                error_stack: error.stack // full stack trace attached for debugging
            });
        }
    }

    // =================================================
    //  Core Logic Functions
    // =================================================

    // 2a. Core logic of the "greet" tool
    async function greet_core_logic(params: { user_name: string }): Promise<string> {
        if (!params.user_name || params.user_name.trim() === '') {
            throw new Error("user_name must not be empty.");
        }
        const greeting = `Hello, ${params.user_name}! This tool uses the final wrapper pattern.`;
        return greeting;
    }

    // 2b. Core logic of the "system inspector" tool
    async function inspect_system_core_logic(params: { search_pattern: string }): Promise<object> {
        if (!params.search_pattern) {
            throw new Error("search_pattern must not be empty.");
        }

        console.log(`Starting the system check, search pattern: '${params.search_pattern}'`);

        // To keep the logic readable we call the tools one step at a time
        // 1. First, read the device information
        console.log("Reading device information...");
        const deviceInfo = await Tools.System.getDeviceInfo();
        console.log("Device information retrieved.");

        // 2. Then look for files
        console.log(`Looking for files under the HOME directory ('~'), pattern: '${params.search_pattern}'`);
        const foundFiles = await Tools.Files.find('~', params.search_pattern);
        console.log("File search finished.");

        // Combine both results into one structured object
        return {
            device: deviceInfo,
            files: foundFiles
        };
    }


    // =================================================
    //  Exported Function Layer
    // =================================================

    // 3a. The "greet" function exposed to the AI
    async function greet_exported_function(params: { user_name: string }) {
        await wrap(greet_core_logic, params);
    }

    // 3b. The "system inspector" function exposed to the AI
    async function inspect_system_exported_function(params: { search_pattern: string }) {
        await wrap(inspect_system_core_logic, params);
    }


    // 4. Return every tool that should be exported
    return {
        greet: greet_exported_function,
        system_inspector: inspect_system_exported_function
    };

})();


// =================================================================
// Part 6: Using the Built-in `Tools`
// =================================================================
/*
    The sandbox provides a powerful global object named `Tools`; it is your main doorway to the
    outside world. `Tools` is organised into modules, each covering one kind of functionality.

    The main modules are:
    - `Tools.System`: system-level operations.
      - `getDeviceInfo()`: read device information (model, OS version, ...).
      - `sleep(ms)`: pause the tool for the given number of milliseconds.
      - `exec(command)`: run a shell command.
    - `Tools.Files`: filesystem operations.
      - `read(path)`: read a file.
      - `write(path, content)`: write content to a file.
      - `find(directory, pattern)`: find files matching a pattern inside a directory.
      - `remove(path)`: delete a file or directory.
    - `Tools.Net`: network operations.
      - `fetch(url, options)`: make an HTTP request, much like `fetch` in a browser.
    - `Tools.UI`: interact with the device UI (advanced).
      - `getScreenshot()`: capture the current screen.
      - `findAndClick(text)`: find a UI element containing the given text and tap it.
    - `Tools.Memory`: memory management.
      - `query(query)`: search the memory library.
      - `create(title, content, ...)`: create a new memory.
      - `update(oldTitle, updates)`: update a memory.
      - `deleteMemory(title)`: delete a memory.
      - `link(sourceTitle, targetTitle, ...)`: link two memories.
    - `Tools.FFmpeg`: audio and video processing (advanced).

    Every `Tools` function is async, which means you must call it with `await` and the calling code
    must live inside an `async` function.

    Part 5 already showed how to build a tool named `system_inspector`. It demonstrates exactly:
    1. How to call `Tools.System.getDeviceInfo()` and `Tools.Files.find()` inside a core logic
       function.
    2. How to run several async tools in sequence, waiting for each one before moving on.
    3. How to plug those calls into our robust wrapper pattern.

    Go back and read `inspect_system_core_logic` in Part 5 again — it is the best starting point for
    learning how to use the built-in `Tools`.
*/


// ==========================================
// Final Export
// ==========================================
// Attach the functions returned by the final IIFE to exports.
// `greet` and `system_inspector` here must match the tool `name` values declared in METADATA.
exports.greet = finalTool.greet;
exports.system_inspector = finalTool.system_inspector;

/*
    🎓 Congratulations! You have completed the whole journey from zero to a working tool.

    A recap of how we arrived at the final shape of the code:
    1. **Core syntax**: the basic building blocks of the language.
    2. **Basic tools + complete()**: what an AI tool really is and how it reports back.
    3. **Metadata + exports**: how the AI discovers and calls your tools.
    4. **IIFE pattern**: scope isolation to avoid name collisions and keep code modular.
    5. **Wrapper pattern**: separating business logic from boilerplate for shorter, sturdier,
       easier-to-maintain tools.
    6. **The built-in `Tools`**: using the system toolkit to reach files, the network and the OS.

    The "Wrapper + IIFE + Tools" combination is a battle-tested best practice, and it is strongly
    recommended for your own tools.
*/

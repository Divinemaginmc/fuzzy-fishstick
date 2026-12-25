package com.ai.assistance.vexia.core.tools.javascript

internal fun buildComposeDslRuntimeWrappedScript(script: String): String {
    return """
        $script

        (function() {
            function __vexia_is_promise(__value) {
                return !!(__value && typeof __value.then === 'function');
            }

            function __vexia_wrap_compose_response(__bundle, __tree, __actionResult) {
                var __response = {
                    state: __bundle.state,
                    memo: __bundle.memo
                };
                if (typeof __tree !== 'undefined') {
                    __response.tree = __tree;
                }
                if (typeof __actionResult !== 'undefined') {
                    __response.actionResult = __actionResult;
                }
                return __response;
            }

            function __vexia_build_compose_response(__bundle, __entry, __actionResult) {
                var __tree = __entry(__bundle.ctx);
                if (__vexia_is_promise(__tree)) {
                    return __tree.then(function(__resolvedTree) {
                        return __vexia_wrap_compose_response(
                            __bundle,
                            __resolvedTree,
                            __actionResult
                        );
                    });
                }
                return __vexia_wrap_compose_response(__bundle, __tree, __actionResult);
            }

            function __vexiaResolveComposeEntry() {
                try {
                    if (typeof module !== 'undefined' && module && module.exports) {
                        if (typeof module.exports.default === 'function') {
                            return module.exports.default;
                        }
                        if (typeof module.exports.Screen === 'function') {
                            return module.exports.Screen;
                        }
                    }
                    if (typeof exports !== 'undefined' && exports) {
                        if (typeof exports.default === 'function') {
                            return exports.default;
                        }
                        if (typeof exports.Screen === 'function') {
                            return exports.Screen;
                        }
                    }
                    if (typeof window !== 'undefined') {
                        if (typeof window.default === 'function') {
                            return window.default;
                        }
                        if (typeof window.Screen === 'function') {
                            return window.Screen;
                        }
                    }
                } catch (e) {
                    console.error('resolve compose entry failed:', e);
                }
                return null;
            }

            function __vexia_render_compose_dsl(__runtimeOptions) {
                if (typeof VexiaComposeDslRuntime === 'undefined') {
                    throw new Error('VexiaComposeDslRuntime bridge is not initialized');
                }
                var __root = typeof globalThis !== 'undefined'
                    ? globalThis
                    : (typeof window !== 'undefined' ? window : this);
                var __activeCallRuntime =
                    typeof __root.__vexia_call_runtime_ref === 'object' && __root.__vexia_call_runtime_ref
                        ? __root.__vexia_call_runtime_ref
                        : null;
                var __options = __runtimeOptions && typeof __runtimeOptions === 'object'
                    ? Object.assign({}, __runtimeOptions)
                    : {};
                if (__activeCallRuntime) {
                    __options.__vexia_call_runtime = __activeCallRuntime;
                }
                var __bundle = VexiaComposeDslRuntime.createContext(__options);
                var __entry = __vexiaResolveComposeEntry();
                if (typeof __entry !== 'function') {
                    throw new Error(
                        'compose_dsl entry function not found, expected default export or Screen function'
                    );
                }
                if (__activeCallRuntime && typeof __bundle.setCallRuntime === 'function') {
                    __bundle.setCallRuntime(__activeCallRuntime);
                }
                __root.__vexia_compose_bundle = __bundle;
                __root.__vexia_compose_entry = __entry;
                return __vexia_build_compose_response(__bundle, __entry);
            }

            function __vexia_rerender_compose_dsl(__runtimeOptions) {
                var __root = typeof globalThis !== 'undefined'
                    ? globalThis
                    : (typeof window !== 'undefined' ? window : this);
                var __bundle = __root.__vexia_compose_bundle;
                var __entry = __root.__vexia_compose_entry;
                if (!__bundle || typeof __entry !== 'function') {
                    throw new Error('compose_dsl runtime is not initialized, render first');
                }
                var __activeCallRuntime =
                    typeof __root.__vexia_call_runtime_ref === 'object' && __root.__vexia_call_runtime_ref
                        ? __root.__vexia_call_runtime_ref
                        : null;
                var __options = __runtimeOptions && typeof __runtimeOptions === 'object'
                    ? Object.assign({}, __runtimeOptions)
                    : {};
                if (__activeCallRuntime) {
                    __options.__vexia_call_runtime = __activeCallRuntime;
                }
                if (typeof __bundle.updateRuntimeOptions === 'function') {
                    __bundle.updateRuntimeOptions(__options);
                }
                if (__activeCallRuntime && typeof __bundle.setCallRuntime === 'function') {
                    __bundle.setCallRuntime(__activeCallRuntime);
                }
                return __vexia_build_compose_response(__bundle, __entry);
            }

            function __vexia_dispatch_compose_dsl_action(__actionRequest) {
                var __root = typeof globalThis !== 'undefined'
                    ? globalThis
                    : (typeof window !== 'undefined' ? window : this);
                var __bundle = __root.__vexia_compose_bundle;
                var __entry = __root.__vexia_compose_entry;
                if (!__bundle || typeof __entry !== 'function') {
                    throw new Error('compose_dsl runtime is not initialized, render first');
                }
                if (typeof __bundle.invokeAction !== 'function') {
                    throw new Error('compose_dsl runtime action bridge is not available');
                }
                var __activeCallRuntime =
                    typeof __root.__vexia_call_runtime_ref === 'object' && __root.__vexia_call_runtime_ref
                        ? __root.__vexia_call_runtime_ref
                        : null;

                var __request =
                    __actionRequest && typeof __actionRequest === 'object'
                        ? __actionRequest
                        : {};
                var __runtimeOptions = Object.assign({}, __request);
                if (__activeCallRuntime) {
                    __runtimeOptions.__vexia_call_runtime = __activeCallRuntime;
                }
                if (typeof __bundle.updateRuntimeOptions === 'function') {
                    __bundle.updateRuntimeOptions(__runtimeOptions);
                }
                if (__activeCallRuntime && typeof __bundle.setCallRuntime === 'function') {
                    __bundle.setCallRuntime(__activeCallRuntime);
                }
                var __actionId = String(
                    __request.__action_id || __request.actionId || ''
                ).trim();
                if (!__actionId) {
                    throw new Error('compose action id is required');
                }

                var __payload =
                    Object.prototype.hasOwnProperty.call(__request, '__action_payload')
                        ? __request.__action_payload
                        : __request.payload;
                var __noRender =
                    __payload &&
                    typeof __payload === 'object' &&
                    (__payload.__no_render === true ||
                        __payload.__noRender === true ||
                        __payload.__local === true);

                function __vexia_send_intermediate_result(__value) {
                    if (typeof sendIntermediateResult !== 'function') {
                        return;
                    }
                    sendIntermediateResult(__value);
                }

                var __actionSettled = false;
                var __intermediateRenderQueued = false;
                var __intermediateRenderInFlight = false;
                var __unsubscribeStateChange = null;

                function __vexia_finalize_action() {
                    __actionSettled = true;
                    if (typeof __unsubscribeStateChange === 'function') {
                        try {
                            __unsubscribeStateChange();
                        } catch (__unsubscribeError) {
                        }
                        __unsubscribeStateChange = null;
                    }
                }

                function __vexia_render_and_send_intermediate() {
                    if (__actionSettled) {
                        return null;
                    }
                    try {
                        var __intermediateResponse = __vexia_build_compose_response(__bundle, __entry);
                        if (__vexia_is_promise(__intermediateResponse)) {
                            return __intermediateResponse.then(function(__resolvedIntermediate) {
                                if (!__actionSettled) {
                                    __vexia_send_intermediate_result(__resolvedIntermediate);
                                }
                            });
                        }
                        __vexia_send_intermediate_result(__intermediateResponse);
                    } catch (__intermediateError) {
                        try {
                            console.warn('compose intermediate render failed:', __intermediateError);
                        } catch (__ignore) {
                        }
                    }
                    return null;
                }

                function __vexia_process_intermediate_queue() {
                    if (__actionSettled || __intermediateRenderInFlight || !__intermediateRenderQueued) {
                        return;
                    }
                    __intermediateRenderQueued = false;
                    __intermediateRenderInFlight = true;
                    var __renderResult = __vexia_render_and_send_intermediate();
                    if (__vexia_is_promise(__renderResult)) {
                        __renderResult.then(
                            function() {},
                            function() {}
                        ).then(function() {
                            __intermediateRenderInFlight = false;
                            if (__intermediateRenderQueued && !__actionSettled) {
                                __vexia_process_intermediate_queue();
                            }
                        });
                        return;
                    }
                    __intermediateRenderInFlight = false;
                    if (__intermediateRenderQueued && !__actionSettled) {
                        __vexia_process_intermediate_queue();
                    }
                }

                function __vexia_schedule_intermediate_render() {
                    if (__actionSettled) {
                        return;
                    }
                    __intermediateRenderQueued = true;
                    Promise.resolve().then(function() {
                        __vexia_process_intermediate_queue();
                    });
                }

                function __vexia_flush_state_changes() {
                    if (!__bundle || typeof __bundle.flushStateChanges !== 'function') {
                        return Promise.resolve();
                    }
                    try {
                        var __flushResult = __bundle.flushStateChanges();
                        if (__vexia_is_promise(__flushResult)) {
                            return __flushResult;
                        }
                    } catch (__flushError) {
                        try {
                            console.warn('compose state flush failed:', __flushError);
                        } catch (__ignore) {
                        }
                    }
                    return Promise.resolve();
                }

                function __vexia_build_final_response(__actionResult) {
                    return __vexia_flush_state_changes().then(function() {
                        if (__noRender) {
                            return __vexia_wrap_compose_response(
                                __bundle,
                                undefined,
                                __actionResult
                            );
                        }
                        return __vexia_build_compose_response(
                            __bundle,
                            __entry,
                            __actionResult
                        );
                    });
                }

                if (typeof __bundle.subscribeStateChange === 'function') {
                    if (!__noRender) {
                        __unsubscribeStateChange = __bundle.subscribeStateChange(function() {
                            __vexia_schedule_intermediate_render();
                        });
                    }
                }

                var __maybePromise;
                try {
                    __maybePromise = __bundle.invokeAction(__actionId, __payload);
                } catch (__actionError) {
                    __vexia_finalize_action();
                    throw __actionError;
                }
                if (__maybePromise && typeof __maybePromise.then === 'function') {
                    if (!__noRender) {
                        // For async actions, schedule a render checkpoint immediately.
                        // Additional state updates during await phases are pushed by state-change listeners.
                        __vexia_schedule_intermediate_render();
                    }
                    return __maybePromise.then(function(__resolvedActionResult) {
                        return __vexia_build_final_response(__resolvedActionResult).then(function(__finalResponse) {
                            __vexia_finalize_action();
                            return __finalResponse;
                        });
                    }, function(__actionError) {
                        __vexia_finalize_action();
                        throw __actionError;
                    });
                }
                return __vexia_build_final_response(__maybePromise).then(function(__finalResponse) {
                    __vexia_finalize_action();
                    return __finalResponse;
                });
            }

            if (typeof exports !== 'undefined' && exports) {
                exports.__vexia_render_compose_dsl = __vexia_render_compose_dsl;
                exports.__vexia_rerender_compose_dsl = __vexia_rerender_compose_dsl;
                exports.__vexia_dispatch_compose_dsl_action =
                    __vexia_dispatch_compose_dsl_action;
            }
            if (typeof module !== 'undefined' && module && module.exports) {
                module.exports.__vexia_render_compose_dsl = __vexia_render_compose_dsl;
                module.exports.__vexia_rerender_compose_dsl = __vexia_rerender_compose_dsl;
                module.exports.__vexia_dispatch_compose_dsl_action =
                    __vexia_dispatch_compose_dsl_action;
            }
            var __root = typeof globalThis !== 'undefined'
                ? globalThis
                : (typeof window !== 'undefined' ? window : this);
            __root.__vexia_render_compose_dsl = __vexia_render_compose_dsl;
            __root.__vexia_rerender_compose_dsl = __vexia_rerender_compose_dsl;
            __root.__vexia_dispatch_compose_dsl_action =
                __vexia_dispatch_compose_dsl_action;
        })();
    """.trimIndent()
}

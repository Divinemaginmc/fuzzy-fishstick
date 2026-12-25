/* METADATA
{
    "name": "system_tools",

    "display_name": {
        "en": "System Tools"
    },
    "description": {
        "en": "System-level operations: settings management, app install/uninstall & launch, notification retrieval, location services, device info queries, plus Intent/broadcast execution."
    },
    "enabledByDefault": true,
    "category": "System",
    "tools": [
        {
            "name": "get_system_setting",
            "description": { "en": "Get the value of a system setting. Requires user authorization." },
            "parameters": [
                { "name": "setting", "description": { "en": "Setting key/name" }, "type": "string", "required": true },
                { "name": "namespace", "description": { "en": "Namespace: system/secure/global (default: system)" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "modify_system_setting",
            "description": { "en": "Modify the value of a system setting. Requires user authorization." },
            "parameters": [
                { "name": "setting", "description": { "en": "Setting key/name" }, "type": "string", "required": true },
                { "name": "value", "description": { "en": "Setting value" }, "type": "string", "required": true },
                { "name": "namespace", "description": { "en": "Namespace: system/secure/global (default: system)" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "install_app",
            "description": { "en": "Install an app. Requires user authorization." },
            "parameters": [
                { "name": "path", "description": { "en": "APK file path" }, "type": "string", "required": true }
            ]
        },
        {
            "name": "uninstall_app",
            "description": { "en": "Uninstall an app. Requires user authorization." },
            "parameters": [
                { "name": "package_name", "description": { "en": "App package name" }, "type": "string", "required": true },
                { "name": "keep_data", "description": { "en": "Whether to keep app data (default: false)" }, "type": "boolean", "required": false }
            ]
        },
        {
            "name": "list_installed_apps",
            "description": { "en": "List installed apps. Requires user authorization." },
            "parameters": [
                { "name": "include_system_apps", "description": { "en": "Whether to include system apps (default: false)" }, "type": "boolean", "required": false }
            ]
        },
        {
            "name": "start_app",
            "description": { "en": "Launch an app. Requires user authorization." },
            "parameters": [
                { "name": "package_name", "description": { "en": "App package name" }, "type": "string", "required": true },
                { "name": "activity", "description": { "en": "Optional activity name" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "stop_app",
            "description": { "en": "Force stop a running app. Requires user authorization." },
            "parameters": [
                { "name": "package_name", "description": { "en": "App package name" }, "type": "string", "required": true }
            ]
        },
        {
            "name": "send_broadcast",
            "description": { "en": "Send a broadcast (Broadcast Intent). Requires user authorization." },
            "parameters": [
                { "name": "action", "description": { "en": "Intent action, e.g. android.intent.action.VIEW" }, "type": "string", "required": true },
                { "name": "package_name", "description": { "en": "Optional: restrict target package" }, "type": "string", "required": false },
                { "name": "component", "description": { "en": "Optional: component package/class, takes priority over package_name" }, "type": "string", "required": false },
                { "name": "uri", "description": { "en": "Optional: data uri" }, "type": "string", "required": false },
                { "name": "extras", "description": { "en": "Optional: extras (object for parameters)" }, "type": "object", "required": false }
            ]
        },
        {
            "name": "execute_intent",
            "description": { "en": "Execute an Intent (Activity/Service/Broadcast) with extras parameters. Requires user authorization." },
            "parameters": [
                { "name": "type", "description": { "en": "Type: activity/broadcast/service (default: activity)" }, "type": "string", "required": false },
                { "name": "action", "description": { "en": "Intent action (either action or component is required)" }, "type": "string", "required": false },
                { "name": "package_name", "description": { "en": "Optional: package name" }, "type": "string", "required": false },
                { "name": "component", "description": { "en": "Optional: component package/class" }, "type": "string", "required": false },
                { "name": "uri", "description": { "en": "Optional: data uri" }, "type": "string", "required": false },
                { "name": "flags", "description": { "en": "Optional: flags (integer or JSON array string)" }, "type": "string", "required": false },
                { "name": "extras", "description": { "en": "Optional: extras (object for parameters)" }, "type": "object", "required": false }
            ]
        },
        {
            "name": "get_notifications",
            "description": { "en": "Retrieve device notifications." },
            "parameters": [
                { "name": "limit", "description": { "en": "Max number of entries to return (default: 10)" }, "type": "number", "required": false },
                { "name": "include_ongoing", "description": { "en": "Whether to include ongoing notifications (default: false)" }, "type": "boolean", "required": false }
            ]
        },
        {
            "name": "get_app_usage_time",
            "description": { "en": "Get app foreground usage time. Requires Usage Access permission." },
            "parameters": [
                { "name": "package_name", "description": { "en": "Optional exact package name" }, "type": "string", "required": false },
                { "name": "since_hours", "description": { "en": "How many hours to look back (default: 24)" }, "type": "number", "required": false },
                { "name": "limit", "description": { "en": "Max apps to return when package_name is omitted (default: 10)" }, "type": "number", "required": false },
                { "name": "include_system_apps", "description": { "en": "Whether to include system apps when package_name is omitted (default: false)" }, "type": "boolean", "required": false }
            ]
        },
        {
            "name": "get_device_location",
            "description": { "en": "Get current device location." },
            "parameters": [
                { "name": "high_accuracy", "description": { "en": "Use high accuracy mode (default: false)" }, "type": "boolean", "required": false },
                { "name": "timeout", "description": { "en": "Timeout in seconds (default: 10)" }, "type": "number", "required": false }
            ]
        },
        {
            "name": "request_bluetooth_permission",
            "description": { "en": "Request Bluetooth nearby devices permission." },
            "parameters": []
        },
        {
            "name": "get_bluetooth_state",
            "description": { "en": "Get Bluetooth adapter state." },
            "parameters": []
        },
        {
            "name": "request_enable_bluetooth",
            "description": { "en": "Open the system dialog to enable Bluetooth." },
            "parameters": []
        },
        {
            "name": "list_bluetooth_bonded_devices",
            "description": { "en": "List bonded Bluetooth devices." },
            "parameters": []
        },
        {
            "name": "scan_bluetooth_devices",
            "description": { "en": "Scan nearby Bluetooth classic and BLE devices." },
            "parameters": [
                { "name": "duration_ms", "description": { "en": "Scan duration in milliseconds." }, "type": "number", "required": false },
                { "name": "include_ble", "description": { "en": "Whether to include BLE scanning." }, "type": "boolean", "required": false }
            ]
        },
        {
            "name": "bluetooth_connect",
            "description": { "en": "Connect to a Bluetooth classic device." },
            "parameters": [
                { "name": "address", "description": { "en": "Bluetooth MAC address" }, "type": "string", "required": true },
                { "name": "uuid", "description": { "en": "RFCOMM UUID." }, "type": "string", "required": false }
            ]
        },
        {
            "name": "bluetooth_listen",
            "description": { "en": "Listen for another device connecting to this phone over Bluetooth classic." },
            "parameters": [
                { "name": "name", "description": { "en": "Service name." }, "type": "string", "required": false },
                { "name": "uuid", "description": { "en": "RFCOMM UUID." }, "type": "string", "required": false }
            ]
        },
        {
            "name": "bluetooth_accept",
            "description": { "en": "Accept one incoming connection from a Bluetooth classic listener." },
            "parameters": [
                { "name": "listener_session_id", "description": { "en": "Listener session ID" }, "type": "string", "required": true },
                { "name": "timeout_ms", "description": { "en": "Wait time in milliseconds." }, "type": "number", "required": false }
            ]
        },
        {
            "name": "bluetooth_send",
            "description": { "en": "Send text or base64 bytes to a Bluetooth classic session." },
            "parameters": [
                { "name": "session_id", "description": { "en": "Session ID" }, "type": "string", "required": true },
                { "name": "text", "description": { "en": "UTF-8 text" }, "type": "string", "required": false },
                { "name": "data_base64", "description": { "en": "Base64 bytes" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "bluetooth_read",
            "description": { "en": "Read text or bytes from a Bluetooth classic session." },
            "parameters": [
                { "name": "session_id", "description": { "en": "Session ID" }, "type": "string", "required": true },
                { "name": "max_bytes", "description": { "en": "Maximum bytes to read." }, "type": "number", "required": false },
                { "name": "timeout_ms", "description": { "en": "Wait time in milliseconds." }, "type": "number", "required": false }
            ]
        },
        {
            "name": "bluetooth_send_and_read",
            "description": { "en": "Send to a Bluetooth classic session and read the response." },
            "parameters": [
                { "name": "session_id", "description": { "en": "Session ID" }, "type": "string", "required": true },
                { "name": "text", "description": { "en": "UTF-8 text" }, "type": "string", "required": false },
                { "name": "data_base64", "description": { "en": "Base64 bytes" }, "type": "string", "required": false },
                { "name": "max_bytes", "description": { "en": "Maximum bytes to read." }, "type": "number", "required": false },
                { "name": "timeout_ms", "description": { "en": "Wait time in milliseconds." }, "type": "number", "required": false }
            ]
        },
        {
            "name": "bluetooth_close",
            "description": { "en": "Close a Bluetooth classic, listener, or BLE session." },
            "parameters": [
                { "name": "session_id", "description": { "en": "Session ID" }, "type": "string", "required": true }
            ]
        },
        {
            "name": "bluetooth_ble_connect",
            "description": { "en": "Connect to a BLE device." },
            "parameters": [
                { "name": "address", "description": { "en": "Bluetooth MAC address" }, "type": "string", "required": true },
                { "name": "auto_connect", "description": { "en": "Whether to use auto connect." }, "type": "boolean", "required": false }
            ]
        },
        {
            "name": "bluetooth_ble_discover_services",
            "description": { "en": "Discover BLE services and characteristics." },
            "parameters": [
                { "name": "session_id", "description": { "en": "BLE session ID" }, "type": "string", "required": true },
                { "name": "timeout_ms", "description": { "en": "Wait time in milliseconds." }, "type": "number", "required": false }
            ]
        },
        {
            "name": "bluetooth_ble_read_characteristic",
            "description": { "en": "Read a BLE characteristic." },
            "parameters": [
                { "name": "session_id", "description": { "en": "BLE session ID" }, "type": "string", "required": true },
                { "name": "service_uuid", "description": { "en": "Service UUID" }, "type": "string", "required": true },
                { "name": "characteristic_uuid", "description": { "en": "Characteristic UUID" }, "type": "string", "required": true },
                { "name": "timeout_ms", "description": { "en": "Wait time in milliseconds." }, "type": "number", "required": false }
            ]
        },
        {
            "name": "bluetooth_ble_write_characteristic",
            "description": { "en": "Write a BLE characteristic." },
            "parameters": [
                { "name": "session_id", "description": { "en": "BLE session ID" }, "type": "string", "required": true },
                { "name": "service_uuid", "description": { "en": "Service UUID" }, "type": "string", "required": true },
                { "name": "characteristic_uuid", "description": { "en": "Characteristic UUID" }, "type": "string", "required": true },
                { "name": "text", "description": { "en": "UTF-8 text" }, "type": "string", "required": false },
                { "name": "data_base64", "description": { "en": "Base64 bytes" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "bluetooth_ble_write_and_read_characteristic",
            "description": { "en": "Write a BLE characteristic and read another characteristic response." },
            "parameters": [
                { "name": "session_id", "description": { "en": "BLE session ID" }, "type": "string", "required": true },
                { "name": "write_service_uuid", "description": { "en": "Write service UUID" }, "type": "string", "required": true },
                { "name": "write_characteristic_uuid", "description": { "en": "Write characteristic UUID" }, "type": "string", "required": true },
                { "name": "read_service_uuid", "description": { "en": "Read service UUID" }, "type": "string", "required": true },
                { "name": "read_characteristic_uuid", "description": { "en": "Read characteristic UUID" }, "type": "string", "required": true },
                { "name": "text", "description": { "en": "UTF-8 text" }, "type": "string", "required": false },
                { "name": "data_base64", "description": { "en": "Base64 bytes" }, "type": "string", "required": false },
                { "name": "timeout_ms", "description": { "en": "Wait time in milliseconds." }, "type": "number", "required": false }
            ]
        },
        {
            "name": "bluetooth_ble_subscribe_characteristic",
            "description": { "en": "Subscribe or unsubscribe BLE characteristic notifications." },
            "parameters": [
                { "name": "session_id", "description": { "en": "BLE session ID" }, "type": "string", "required": true },
                { "name": "service_uuid", "description": { "en": "Service UUID" }, "type": "string", "required": true },
                { "name": "characteristic_uuid", "description": { "en": "Characteristic UUID" }, "type": "string", "required": true },
                { "name": "enable", "description": { "en": "Whether to subscribe." }, "type": "boolean", "required": false }
            ]
        },
        {
            "name": "bluetooth_ble_read_notifications",
            "description": { "en": "Read received BLE notifications." },
            "parameters": [
                { "name": "session_id", "description": { "en": "BLE session ID" }, "type": "string", "required": true },
                { "name": "limit", "description": { "en": "Number of notifications to read." }, "type": "number", "required": false }
            ]
        },
        {
            "name": "get_device_info",
            "description": { "en": "Get detailed device information, including model, OS version, memory, storage, network status, etc." },
            "parameters": []
        }
    ]
}*/

const SystemTools = (function () {

    interface ToolResponse {
        success: boolean;
        message: string;
        data?: any;
    }

    type BluetoothScanParams = { duration_ms?: number | string, include_ble?: boolean };
    type BluetoothConnectParams = { address: string, uuid?: string };
    type BluetoothListenParams = { name?: string, uuid?: string };
    type BluetoothAcceptParams = { listener_session_id: string, timeout_ms?: number | string };
    type BluetoothPayloadParams = { session_id: string, text?: string, data_base64?: string };
    type BluetoothReadParams = { session_id: string, max_bytes?: number | string, timeout_ms?: number | string };
    type BluetoothSendAndReadParams = BluetoothPayloadParams & { max_bytes?: number | string, timeout_ms?: number | string };
    type BluetoothCloseParams = { session_id: string };
    type BluetoothBleConnectParams = { address: string, auto_connect?: boolean };
    type BluetoothBleDiscoverParams = { session_id: string, timeout_ms?: number | string };
    type BluetoothBleCharacteristicParams = { session_id: string, service_uuid: string, characteristic_uuid: string, timeout_ms?: number | string };
    type BluetoothBleWriteParams = { session_id: string, service_uuid: string, characteristic_uuid: string, text?: string, data_base64?: string };
    type BluetoothBleWriteAndReadParams = {
        session_id: string,
        write_service_uuid: string,
        write_characteristic_uuid: string,
        read_service_uuid: string,
        read_characteristic_uuid: string,
        text?: string,
        data_base64?: string,
        timeout_ms?: number | string
    };
    type BluetoothBleSubscribeParams = { session_id: string, service_uuid: string, characteristic_uuid: string, enable?: boolean };
    type BluetoothBleReadNotificationsParams = { session_id: string, limit?: number | string };

    async function get_system_setting(params: { setting: string, namespace?: string }): Promise<ToolResponse> {
        const result = await Tools.System.getSetting(params.setting, params.namespace || 'system');
        return { success: true, message: 'System settings retrieved', data: result };
    }

    async function modify_system_setting(params: { setting: string, value: string, namespace?: string }): Promise<ToolResponse> {
        const result = await Tools.System.setSetting(params.setting, params.value, params.namespace || 'system');
        const success = result && result.value === params.value;
        return { success: success, message: success ? 'System settings updated' : 'Failed to update the system settings', data: result };
    }

    async function install_app(params: { path: string }): Promise<ToolResponse> {
        const result = await Tools.System.installApp(params.path);
        return { success: result.success, message: result.success ? 'App installed' : 'App install failed', data: result };
    }

    async function uninstall_app(params: { package_name: string, keep_data?: boolean }): Promise<ToolResponse> {
        const result = await Tools.System.uninstallApp(params.package_name);
        return { success: result.success, message: result.success ? 'App uninstalled' : 'App uninstall failed', data: result };
    }

    async function list_installed_apps(params: { include_system_apps?: boolean }): Promise<ToolResponse> {
        const result = await Tools.System.listApps(params.include_system_apps || false);
        return { success: true, message: 'App list retrieved', data: result };
    }

    async function start_app(params: { package_name: string, activity?: string }): Promise<ToolResponse> {
        const result = await Tools.System.startApp(params.package_name, params.activity);
        return { success: result.success, message: result.success ? 'App started' : 'App start failed', data: result };
    }

    async function stop_app(params: { package_name: string }): Promise<ToolResponse> {
        const result = await Tools.System.stopApp(params.package_name);
        return { success: result.success, message: result.success ? 'App stopped' : 'App stop failed', data: result };
    }

    async function send_broadcast(params: { action: string, package_name?: string, component?: string, uri?: string, extras?: any, extra_key?: string, extra_value?: string, extra_key2?: string, extra_value2?: string }): Promise<ToolResponse> {
        const result = await Tools.System.sendBroadcast({
            action: params.action,
            uri: params.uri,
            package: params.package_name,
            component: params.component,
            extras: params.extras,
            extra_key: params.extra_key,
            extra_value: params.extra_value,
            extra_key2: params.extra_key2,
            extra_value2: params.extra_value2
        });
        return { success: true, message: 'Broadcast sent', data: result };
    }

    async function execute_intent(params: { type?: 'activity' | 'broadcast' | 'service' | string, action?: string, uri?: string, package_name?: string, component?: string, flags?: number | number[] | string, extras?: any }): Promise<ToolResponse> {
        const flags = Array.isArray(params.flags) ? JSON.stringify(params.flags) : params.flags;
        const result = await Tools.System.intent({
            action: params.action,
            uri: params.uri,
            package: params.package_name,
            component: params.component,
            flags: flags as any,
            extras: params.extras,
            type: (params.type as any) || 'activity'
        });
        return { success: true, message: 'Intent executed', data: result };
    }

    async function get_notifications(params: { limit?: number, include_ongoing?: boolean }): Promise<ToolResponse> {
        const result = await Tools.System.getNotifications(params.limit || 10, params.include_ongoing || false);
        return { success: true, message: 'Notifications retrieved', data: result };
    }

    async function get_app_usage_time(params: { package_name?: string, since_hours?: number, limit?: number, include_system_apps?: boolean }): Promise<ToolResponse> {
        const result = await Tools.System.getAppUsageTime({
            packageName: params.package_name,
            sinceHours: params.since_hours || 24,
            limit: params.limit || 10,
            includeSystemApps: params.include_system_apps || false
        });
        return { success: true, message: 'App usage times retrieved', data: result };
    }

    async function get_device_location(params: { high_accuracy?: boolean, timeout?: number, include_address?: boolean }): Promise<ToolResponse> {
        const result = await Tools.System.getLocation(params.high_accuracy || false, params.timeout || 10, params.include_address);
        return { success: true, message: 'Location retrieved', data: result };
    }

    async function request_bluetooth_permission(params: Record<string, never>): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.requestPermission();
        return { success: true, message: 'Bluetooth permission requested', data: result };
    }

    async function get_bluetooth_state(params: Record<string, never>): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.getState();
        return { success: true, message: 'Bluetooth state retrieved', data: result };
    }

    async function request_enable_bluetooth(params: Record<string, never>): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.requestEnable();
        return { success: true, message: 'Bluetooth enable request sent', data: result };
    }

    async function list_bluetooth_bonded_devices(params: Record<string, never>): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.listBondedDevices();
        return { success: true, message: 'Paired Bluetooth devices retrieved', data: result };
    }

    async function scan_bluetooth_devices(params: BluetoothScanParams): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.scan({
            durationMs: params.duration_ms,
            includeBle: params.include_ble
        });
        return { success: true, message: 'Bluetooth scan started', data: result };
    }

    async function bluetooth_connect(params: BluetoothConnectParams): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.connect({
            address: params.address,
            uuid: params.uuid
        });
        return { success: true, message: 'Bluetooth device connected', data: result };
    }

    async function bluetooth_listen(params: BluetoothListenParams): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.listen({
            name: params.name,
            uuid: params.uuid
        });
        return { success: true, message: 'Bluetooth listener created', data: result };
    }

    async function bluetooth_accept(params: BluetoothAcceptParams): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.accept(params.listener_session_id, params.timeout_ms);
        return { success: true, message: 'Bluetooth connection accepted', data: result };
    }

    async function bluetooth_send(params: BluetoothPayloadParams): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.send(params.session_id, {
            text: params.text,
            dataBase64: params.data_base64
        });
        return { success: true, message: 'Bluetooth data sent', data: result };
    }

    async function bluetooth_read(params: BluetoothReadParams): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.read(params.session_id, {
            maxBytes: params.max_bytes,
            timeoutMs: params.timeout_ms
        });
        return { success: true, message: 'Bluetooth data read', data: result };
    }

    async function bluetooth_send_and_read(params: BluetoothSendAndReadParams): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.sendAndRead(params.session_id, {
            text: params.text,
            dataBase64: params.data_base64,
            maxBytes: params.max_bytes,
            timeoutMs: params.timeout_ms
        });
        return { success: true, message: 'Bluetooth data sent and read', data: result };
    }

    async function bluetooth_close(params: BluetoothCloseParams): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.close(params.session_id);
        return { success: true, message: 'Bluetooth session closed', data: result };
    }

    async function bluetooth_ble_connect(params: BluetoothBleConnectParams): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.ble.connect({
            address: params.address,
            autoConnect: params.auto_connect
        });
        return { success: true, message: 'BLE device connected', data: result };
    }

    async function bluetooth_ble_discover_services(params: BluetoothBleDiscoverParams): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.ble.discoverServices(params.session_id, params.timeout_ms);
        return { success: true, message: 'BLE services discovered', data: result };
    }

    async function bluetooth_ble_read_characteristic(params: BluetoothBleCharacteristicParams): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.ble.readCharacteristic(params.session_id, {
            serviceUuid: params.service_uuid,
            characteristicUuid: params.characteristic_uuid,
            timeoutMs: params.timeout_ms
        });
        return { success: true, message: 'BLE characteristic read', data: result };
    }

    async function bluetooth_ble_write_characteristic(params: BluetoothBleWriteParams): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.ble.writeCharacteristic(params.session_id, {
            serviceUuid: params.service_uuid,
            characteristicUuid: params.characteristic_uuid,
            text: params.text,
            dataBase64: params.data_base64
        });
        return { success: true, message: 'BLE characteristic written', data: result };
    }

    async function bluetooth_ble_write_and_read_characteristic(params: BluetoothBleWriteAndReadParams): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.ble.writeAndReadCharacteristic(params.session_id, {
            writeServiceUuid: params.write_service_uuid,
            writeCharacteristicUuid: params.write_characteristic_uuid,
            readServiceUuid: params.read_service_uuid,
            readCharacteristicUuid: params.read_characteristic_uuid,
            text: params.text,
            dataBase64: params.data_base64,
            timeoutMs: params.timeout_ms
        });
        return { success: true, message: 'BLE characteristic written and read', data: result };
    }

    async function bluetooth_ble_subscribe_characteristic(params: BluetoothBleSubscribeParams): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.ble.subscribe(params.session_id, {
            serviceUuid: params.service_uuid,
            characteristicUuid: params.characteristic_uuid,
            enable: params.enable
        });
        return { success: true, message: 'BLE subscription updated', data: result };
    }

    async function bluetooth_ble_read_notifications(params: BluetoothBleReadNotificationsParams): Promise<ToolResponse> {
        const result = await Tools.System.bluetooth.ble.readNotifications(params.session_id, params.limit);
        return { success: true, message: 'BLE notification read', data: result };
    }

    async function get_device_info(params: {}): Promise<ToolResponse> {
        const result = await Tools.System.getDeviceInfo();
        return { success: true, message: 'Device information retrieved', data: result };
    }

    async function wrapToolExecution<P>(func: (params: P) => Promise<ToolResponse>, params: P) {
        try {
            const result = await func(params);
            complete(result);
        } catch (error: any) {
            console.error(`Tool ${func.name} failed unexpectedly`, error);
            complete({
                success: false,
                message: `Unexpected error while running the tool: ${error.message}`,
            });
        }
    }

    async function main() {
        console.log("=== System Tools full test start ===\n");
        const results: any[] = [];

        try {
            // 1. get_device_info (newer tool)
            console.log("1. Testing get_device_info...");
            try {
                const deviceInfoResult = await get_device_info({});
                results.push({ tool: 'get_device_info', result: deviceInfoResult });
                console.log("✓ get_device_info test finished");
                if (deviceInfoResult.data) {
                    console.log(`  device info: ${JSON.stringify(deviceInfoResult.data).substring(0, 100)}...`);
                }
                console.log();
            } catch (error: any) {
                console.log("⚠ get_device_info test failed:", error.message, "\n");
                results.push({ tool: 'get_device_info', result: { success: false, message: error.message } });
            }

            // 2. get_notifications
            console.log("2. Testing get_notifications...");
            try {
                const notificationsResult = await get_notifications({ limit: 5, include_ongoing: false });
                results.push({ tool: 'get_notifications', result: notificationsResult });
                console.log("✓ get_notifications test finished");
                if (notificationsResult.data) {
                    console.log(`  ${notificationsResult.data.length || 0} notifications`);
                }
                console.log();
            } catch (error: any) {
                console.log("⚠ get_notifications test failed:", error.message, "\n");
                results.push({ tool: 'get_notifications', result: { success: false, message: error.message } });
            }

            // 3. get_app_usage_time
            console.log("3. Testing get_app_usage_time...");
            try {
                const usageResult = await get_app_usage_time({ since_hours: 24, limit: 5, include_system_apps: false });
                results.push({ tool: 'get_app_usage_time', result: usageResult });
                console.log("✓ get_app_usage_time test finished");
                if (usageResult.data) {
                    console.log(`  entries returned: ${usageResult.data.entries ? usageResult.data.entries.length : 0}`);
                }
                console.log();
            } catch (error: any) {
                console.log("⚠ get_app_usage_time test failed (usage access permission may be needed):", error.message, "\n");
                results.push({ tool: 'get_app_usage_time', result: { success: false, message: error.message } });
            }

            // 4. get_device_location
            console.log("4. Testing get_device_location...");
            try {
                const locationResult = await get_device_location({ high_accuracy: false, timeout: 5 });
                results.push({ tool: 'get_device_location', result: locationResult });
                console.log("✓ get_device_location test finished");
                if (locationResult.data) {
                    console.log(`  location: ${JSON.stringify(locationResult.data)}`);
                }
                console.log();
            } catch (error: any) {
                console.log("⚠ get_device_location test failed (location permission may be needed):", error.message, "\n");
                results.push({ tool: 'get_device_location', result: { success: false, message: error.message } });
            }

            // 5. list_installed_apps
            console.log("5. Testing list_installed_apps...");
            try {
                const appsResult = await list_installed_apps({ include_system_apps: false });
                results.push({ tool: 'list_installed_apps', result: appsResult });
                console.log("✓ list_installed_apps test finished");
                if (appsResult.data) {
                    console.log(`  installed apps: ${appsResult.data.length || 0}`);
                }
                console.log();
            } catch (error: any) {
                console.log("⚠ list_installed_apps test failed (user authorisation may be needed):", error.message, "\n");
                results.push({ tool: 'list_installed_apps', result: { success: false, message: error.message } });
            }

            // 6. get_system_setting, reading a common setting
            console.log("6. Testing get_system_setting...");
            try {
                const settingResult = await get_system_setting({ setting: 'screen_brightness', namespace: 'system' });
                results.push({ tool: 'get_system_setting', result: settingResult });
                console.log("✓ get_system_setting test finished");
                if (settingResult.data) {
                    console.log(`  screen_brightness = ${settingResult.data.value || settingResult.data}`);
                }
                console.log();
            } catch (error: any) {
                console.log("⚠ get_system_setting test failed:", error.message, "\n");
                results.push({ tool: 'get_system_setting', result: { success: false, message: error.message } });
            }

            // 7-11. Tools that need authorisation or change the system: described only, never executed
            console.log("7-11. Skipping destructive tools and tools that need special permissions:");
            console.log("  ⊘ modify_system_setting - needs WRITE_SETTINGS, modifies system settings");
            console.log("  ⊘ install_app - needs INSTALL_PACKAGES");
            console.log("  ⊘ uninstall_app - needs DELETE_PACKAGES");
            console.log("  ⊘ start_app - needs an app package name, may launch the app");
            console.log("  ⊘ stop_app - needs KILL_BACKGROUND_PROCESSES\n");

            results.push({ tool: 'modify_system_setting', result: { success: null, message: 'not tested, to avoid changing the system' } });
            results.push({ tool: 'install_app', result: { success: null, message: 'not tested, needs an APK file' } });
            results.push({ tool: 'uninstall_app', result: { success: null, message: 'not tested, to avoid uninstalling apps' } });
            results.push({ tool: 'start_app', result: { success: null, message: 'not tested, to avoid launching apps' } });
            results.push({ tool: 'stop_app', result: { success: null, message: 'not tested, to avoid stopping apps' } });

            console.log("=== System Tools test finished ===\n");
            console.log("Test summary:");
            results.forEach((r, i) => {
                const status = r.result.success === true ? '✓' : r.result.success === false ? '✗' : '⊘';
                console.log(`${i + 1}. ${status} ${r.tool}: ${r.result.message}`);
            });

            const successCount = results.filter(r => r.result.success === true).length;
            const failCount = results.filter(r => r.result.success === false).length;
            const skipCount = results.filter(r => r.result.success === null).length;

            console.log(`\nTotal: ${successCount} passed, ${failCount} failed, ${skipCount} skipped`);

            complete({
                success: true,
                message: "System tools full test finished",
                data: {
                    results,
                    summary: {
                        total: results.length,
                        success: successCount,
                        failed: failCount,
                        skipped: skipCount
                    }
                }
            });
        } catch (error: any) {
            console.error("Error during the test:", error);
            complete({
                success: false,
                message: `Test failed: ${error.message}`,
                data: results
            });
        }
    }

    return {
        get_system_setting: (params: { setting: string, namespace?: string }) => wrapToolExecution(get_system_setting, params),
        modify_system_setting: (params: { setting: string, value: string, namespace?: string }) => wrapToolExecution(modify_system_setting, params),
        install_app: (params: { path: string }) => wrapToolExecution(install_app, params),
        uninstall_app: (params: { package_name: string, keep_data?: boolean }) => wrapToolExecution(uninstall_app, params),
        list_installed_apps: (params: { include_system_apps?: boolean }) => wrapToolExecution(list_installed_apps, params),
        start_app: (params: { package_name: string, activity?: string }) => wrapToolExecution(start_app, params),
        stop_app: (params: { package_name: string }) => wrapToolExecution(stop_app, params),
        send_broadcast: (params: { action: string, package_name?: string, component?: string, uri?: string, extras?: any }) => wrapToolExecution(send_broadcast, params),
        execute_intent: (params: { type?: 'activity' | 'broadcast' | 'service' | string, action?: string, uri?: string, package_name?: string, component?: string, flags?: number | number[] | string, extras?: any }) => wrapToolExecution(execute_intent, params),
        get_notifications: (params: { limit?: number, include_ongoing?: boolean }) => wrapToolExecution(get_notifications, params),
        get_app_usage_time: (params: { package_name?: string, since_hours?: number, limit?: number, include_system_apps?: boolean }) => wrapToolExecution(get_app_usage_time, params),
        get_device_location: (params: { high_accuracy?: boolean, timeout?: number }) => wrapToolExecution(get_device_location, params),
        request_bluetooth_permission: (params: Record<string, never>) => wrapToolExecution(request_bluetooth_permission, params),
        get_bluetooth_state: (params: Record<string, never>) => wrapToolExecution(get_bluetooth_state, params),
        request_enable_bluetooth: (params: Record<string, never>) => wrapToolExecution(request_enable_bluetooth, params),
        list_bluetooth_bonded_devices: (params: Record<string, never>) => wrapToolExecution(list_bluetooth_bonded_devices, params),
        scan_bluetooth_devices: (params: BluetoothScanParams) => wrapToolExecution(scan_bluetooth_devices, params),
        bluetooth_connect: (params: BluetoothConnectParams) => wrapToolExecution(bluetooth_connect, params),
        bluetooth_listen: (params: BluetoothListenParams) => wrapToolExecution(bluetooth_listen, params),
        bluetooth_accept: (params: BluetoothAcceptParams) => wrapToolExecution(bluetooth_accept, params),
        bluetooth_send: (params: BluetoothPayloadParams) => wrapToolExecution(bluetooth_send, params),
        bluetooth_read: (params: BluetoothReadParams) => wrapToolExecution(bluetooth_read, params),
        bluetooth_send_and_read: (params: BluetoothSendAndReadParams) => wrapToolExecution(bluetooth_send_and_read, params),
        bluetooth_close: (params: BluetoothCloseParams) => wrapToolExecution(bluetooth_close, params),
        bluetooth_ble_connect: (params: BluetoothBleConnectParams) => wrapToolExecution(bluetooth_ble_connect, params),
        bluetooth_ble_discover_services: (params: BluetoothBleDiscoverParams) => wrapToolExecution(bluetooth_ble_discover_services, params),
        bluetooth_ble_read_characteristic: (params: BluetoothBleCharacteristicParams) => wrapToolExecution(bluetooth_ble_read_characteristic, params),
        bluetooth_ble_write_characteristic: (params: BluetoothBleWriteParams) => wrapToolExecution(bluetooth_ble_write_characteristic, params),
        bluetooth_ble_write_and_read_characteristic: (params: BluetoothBleWriteAndReadParams) => wrapToolExecution(bluetooth_ble_write_and_read_characteristic, params),
        bluetooth_ble_subscribe_characteristic: (params: BluetoothBleSubscribeParams) => wrapToolExecution(bluetooth_ble_subscribe_characteristic, params),
        bluetooth_ble_read_notifications: (params: BluetoothBleReadNotificationsParams) => wrapToolExecution(bluetooth_ble_read_notifications, params),
        get_device_info: (params: {}) => wrapToolExecution(get_device_info, params),
        main,
    };
})();

exports.get_system_setting = SystemTools.get_system_setting;
exports.modify_system_setting = SystemTools.modify_system_setting;
exports.install_app = SystemTools.install_app;
exports.uninstall_app = SystemTools.uninstall_app;
exports.list_installed_apps = SystemTools.list_installed_apps;
exports.start_app = SystemTools.start_app;
exports.stop_app = SystemTools.stop_app;
exports.send_broadcast = SystemTools.send_broadcast;
exports.execute_intent = SystemTools.execute_intent;
exports.get_notifications = SystemTools.get_notifications;
exports.get_app_usage_time = SystemTools.get_app_usage_time;
exports.get_device_location = SystemTools.get_device_location;
exports.request_bluetooth_permission = SystemTools.request_bluetooth_permission;
exports.get_bluetooth_state = SystemTools.get_bluetooth_state;
exports.request_enable_bluetooth = SystemTools.request_enable_bluetooth;
exports.list_bluetooth_bonded_devices = SystemTools.list_bluetooth_bonded_devices;
exports.scan_bluetooth_devices = SystemTools.scan_bluetooth_devices;
exports.bluetooth_connect = SystemTools.bluetooth_connect;
exports.bluetooth_listen = SystemTools.bluetooth_listen;
exports.bluetooth_accept = SystemTools.bluetooth_accept;
exports.bluetooth_send = SystemTools.bluetooth_send;
exports.bluetooth_read = SystemTools.bluetooth_read;
exports.bluetooth_send_and_read = SystemTools.bluetooth_send_and_read;
exports.bluetooth_close = SystemTools.bluetooth_close;
exports.bluetooth_ble_connect = SystemTools.bluetooth_ble_connect;
exports.bluetooth_ble_discover_services = SystemTools.bluetooth_ble_discover_services;
exports.bluetooth_ble_read_characteristic = SystemTools.bluetooth_ble_read_characteristic;
exports.bluetooth_ble_write_characteristic = SystemTools.bluetooth_ble_write_characteristic;
exports.bluetooth_ble_write_and_read_characteristic = SystemTools.bluetooth_ble_write_and_read_characteristic;
exports.bluetooth_ble_subscribe_characteristic = SystemTools.bluetooth_ble_subscribe_characteristic;
exports.bluetooth_ble_read_notifications = SystemTools.bluetooth_ble_read_notifications;
exports.get_device_info = SystemTools.get_device_info;
exports.main = SystemTools.main;

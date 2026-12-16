import Benchmark from './Benchmark';
import Colors from './Colors';
import Json, { stringify } from './Json';
import Label from './Label';
import Screen from './Screen';
import Table from './Table';
import TimeTrack from './TimeTrack';
import Validate from './Validate';
import { _LaraDumps } from '../types';
import { frame, item } from './Envelope';

const defaultHost = 'http://127.0.0.1:9191';

let legacy = false;
let queue: Promise<unknown> = Promise.resolve();

const LIBRARY_FRAME = /\/(?:laradumps-js\/(?:index\.js|src\/)|laradumps(?:\.min)?\.m?js)/;
const FRAME_FILE = /((?:https?:\/\/|file:\/\/|\/)[^\s)]+):(\d+):(\d+)/;

const LaraDumps: _LaraDumps = {
    instanceId: null,
    requestId: null,
    server: null,
    params: [],

    generateIds(): _LaraDumps {
        this.server = globalThis.CONFIG_LARADUMPS?.host ?? defaultHost;
        this.instanceId = this.makeUUID();
        this.requestId = this.makeUUID();

        return this;
    },

    makeUUID(): string {
        const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
        bytes[6] = (bytes[6] & 0x0f) | 0x40;
        bytes[8] = (bytes[8] & 0x3f) | 0x80;
        const hex = Array.prototype.map.call(bytes, (b: number) => (b + 0x100).toString(16).slice(1)).join('');

        return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    },

    ...Colors,
    ...Screen,
    ...Label,
    ...TimeTrack,
    ...Table,
    ...Json,
    ...Validate,
    ...Benchmark,

    clear(): _LaraDumps {
        return this.send("clear", {
            "clear": {}
        })
    },

    die(): void {
        throw new Error("Exception to stop the execution!");
    },

    label(label: string): _LaraDumps {
        return this.send("label", {
            "with_label": {
                label
            }
        });
    },

    dump(param: any): _LaraDumps {
        const type = param === null ? 'null' : typeof(param);

        if (type === 'object' || (type === 'string' && /^\s*[\[{]/.test(param) && this.isValidJson(param))) {
            return this.json(param);
        }

        const value = type === 'function'
            ? `[Function ${param.name || 'anonymous'}]`
            : ['bigint', 'symbol', 'undefined'].indexOf(type) !== -1 ? String(param) : param;

        return this.send("dump", {
            "dump": {
                "dump": value,
                "original_content": value,
                "variable_type": type,
            }
        });
    },

    send(type: string, data: object): _LaraDumps {
        const trace: any = this.getStackTrace();
        let filePath: string | undefined;
        if (trace?.file) {
            if (/^https?:\/\//i.test(trace.file) || /^file:\/\//i.test(trace.file)) {
                try {
                    filePath = new URL(trace.file).pathname;
                } catch {
                    filePath = trace.file;
                }
            } else {
                filePath = trace.file;
            }
        }
        const resolvedPath = filePath ?? "Browser";

        const config: Record<string, any> = globalThis.CONFIG_LARADUMPS ?? {};
        const payload = {
            id: this.instanceId,
            request_id: this.requestId,
            application_path: config.application_path ?? "",
            auto_invoke_app: config.auto_invoke_app,
            ide_handle: {
                separator: "/",
                line: trace?.line,
                real_path: resolvedPath,
                class_name: resolvedPath.split(/[\\/]/).pop() ?? "Browser",
                project_path: resolvedPath.split(/[\\/]/).slice(0, -1).join('/') ?? "Browser",
                workdir: config.workdir,
                wsl_config: config.wsl_config,
            },
            type: type,
            with_label: {
                label: ""
            },
            to_screen: {
                screen_name: "home",
                raise_in: 0,
                new_window: false,
            },
            extra: {},
            code_snippet: '',
            ...data
        };

        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (config.token) headers['X-LaraDumps-Token'] = config.token;

        const server = this.server ?? config.host ?? defaultHost;
        const post = (path: string, body: object) => fetch(`${server}${path}`, {
            method: 'POST',
            headers,
            body: stringify(body),
        });

        const v4 = () => post('/api/dumps', payload);

        queue = queue.then(() => (legacy ? v4() : post('/v5/ingest', frame([item(payload)], config)).then((response) => {
            if (response.status !== 404) return response;
            if (!legacy) console.warn('LaraDumps: app without /v5/ingest, sending v4 to /api/dumps. Update the app.');
            legacy = true;
            return v4();
        }))).catch((error) => {
            console.error("LaraDumps:", error);
        });

        return this;
    },

    getStackTrace(): object {
        const stack: string = new Error().stack;
        const track: any = {stack};

        let stackLines: string[] = stack ? stack.split("\n") : [];
        const own = stackLines[1]?.match(FRAME_FILE)?.[1];
        let callerLine: string | undefined = stackLines.slice(2).find((line) => {
            const file = line.match(FRAME_FILE)?.[1];
            return file !== undefined && file !== own && !LIBRARY_FRAME.test(file);
        });

        if (stack && stack.includes('[Alpine]')) {
            stackLines = stackLines.filter(line => line.includes('[Alpine]'));
            callerLine = stackLines[0]?.split('),')[0];
        }

        const match = callerLine?.match(FRAME_FILE);

        if (match) {
            const [_, file, line, column] = match;

            track.file = file;
            track.line = line;
            track.column = column;
        }

        return track;
    }
};

export default LaraDumps;

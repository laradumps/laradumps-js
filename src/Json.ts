import { _Json, _LaraDumps } from "../types";

const readable = (value: any): any => {
    const tag = Object.prototype.toString.call(value);
    if (tag === '[object Map]') return Object.fromEntries(Array.from(value as Map<any, any>, ([key, item]) => [String(key), item]));
    if (tag === '[object Set]') return Array.from(value);
    if (tag === '[object Error]') return { name: value.name, message: value.message, stack: value.stack };
    return value;
};

export function stringify(value: any): string {
    const path: [any, any][] = [];

    const text = JSON.stringify(value, function (_key, item) {
        if (typeof item === 'bigint') return `${item}n`;
        if (typeof item === 'function') return `[Function ${item.name || 'anonymous'}]`;
        if (typeof item === 'symbol') return String(item);
        if (item === null || typeof item !== 'object') return item;

        while (path.length > 0 && path[path.length - 1][1] !== this) path.pop();
        if (path.some(([original]) => original === item)) return '[Circular]';

        const out = readable(item);
        path.push([item, out]);
        return out;
    });

    return text ?? 'null';
}

export default {
    json(json: any): _LaraDumps {
        const text = typeof json === 'string' ? json : stringify(json);

        return this.isValidJson(text) ? this.sendJson(text) : this.dump(text);
    },

    isValidJson(json: any): boolean {
        try {
            JSON.parse(json);
        } catch (e) {
            return false;
        }

        return true;
    },

    sendJson(json: any): _LaraDumps {
        json = typeof json !== 'string' ? stringify(json) : json;

        return this.send("json", {
            "json": {
                "string": json,
                "original_content": json
            }
        });
    },
} as _Json;

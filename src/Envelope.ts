export const VERSION = 5;
export const CLIENT = 'laradumps-js';

const PATCH_TYPES = ['label', 'color', 'screen'];

const pick = (value: any, key: string): any => (value && typeof value === 'object' ? value[key] : undefined);

const cut = (value: any, max: number): any => (typeof value === 'string' ? value.slice(0, max) : value);

const compact = (value: Record<string, any>): Record<string, any> => {
    const out: Record<string, any> = {};
    Object.keys(value).forEach((key) => {
        if (value[key] !== undefined && value[key] !== null && value[key] !== '') out[key] = value[key];
    });
    return out;
};

export function frame(items: object[], config: any = {}): object {
    return {
        v: VERSION,
        client: CLIENT,
        project: compact({
            path: config.application_path,
            workdir: config.workdir,
            wsl: config.wsl_config,
            separator: '/',
        }),
        items,
    };
}

const WIRE_TYPES: Record<string, [string, string?]> = {
    time_track: ['time'],
    validate: ['check', 'contains'],
    json_validate: ['check', 'json'],
};

export function item(payload: any): object {
    const type = typeof payload.type === 'string' ? payload.type : 'dump';
    const id = payload.id;

    if (PATCH_TYPES.indexOf(type) !== -1) {
        const set = type === 'label'
            ? { label: cut(String(pick(payload.with_label, 'label') ?? ''), 400) }
            : type === 'color'
                ? { color: cut(String(pick(payload.color, 'color') ?? payload.color ?? ''), 40) }
                : compact({
                    screen: cut(pick(payload.to_screen, 'screen_name') || 'home', 120),
                    raise: pick(payload.to_screen, 'raise_in') ? true : undefined,
                    window: pick(payload.to_screen, 'new_window') ? true : undefined,
                });

        return { id: `${id}:${type}`, type: 'patch', body: { ref: id, set } };
    }

    const handle = payload.ide_handle;
    const file = pick(handle, 'real_path');
    const screen = pick(payload.to_screen, 'screen_name');
    const ui = compact({
        screen: screen === 'home' ? undefined : cut(screen, 120),
        label: cut(pick(payload.with_label, 'label'), 400),
        raise: payload.auto_invoke_app ? true : undefined,
        window: pick(payload.to_screen, 'new_window') ? true : undefined,
    });

    const [wireType, kind] = WIRE_TYPES[type] ?? [type];
    const body = payload[type] ?? null;

    return compact({
        id,
        type: wireType,
        at: Date.now(),
        trace: payload.request_id,
        src: file ? { file, line: Number(pick(handle, 'line')) || 0 } : undefined,
        ui: Object.keys(ui).length > 0 ? ui : undefined,
        body: kind ? { kind, ...(body && typeof body === 'object' ? body : {}) } : body,
    });
}

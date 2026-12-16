import { _LaraDumps } from "./types.js";

export interface LaraDumpsConfig {
    port?: number;
    host?: string;
    auto_invoke_app?: boolean;
    workdir?: string;
    wsl_config?: string;
    application_path?: string;
    token?: string;
}

export function configure(config: LaraDumpsConfig): void;
export function ds(...params: any[]): _LaraDumps;
export function dsq(...params: any[]): never;
export function sleep(ms: number): Promise<void>;

declare const LaraDumps: _LaraDumps;
export default LaraDumps;

declare global {
    function ds(...params: any[]): _LaraDumps;
    function dsd(...params: any[]): never;
}

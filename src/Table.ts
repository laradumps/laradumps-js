import { _LaraDumps, _Table } from "../types";

export default {
    table(values: any[] = [], label: string = ''): _LaraDumps {
        const list = Array.isArray(values) ? values : [];
        const isRecordList = list.length > 0 && list.every((row) => row !== null && typeof row === "object" && !Array.isArray(row));

        let columns: string[] = [];
        let rows: any[][] = [];

        if (isRecordList) {
            list.forEach((row) => {
                Object.keys(row).forEach((key) => {
                    if (columns.indexOf(key) === -1) columns.push(key);
                });
            });
            rows = list.map((row) => columns.map((col) => (row[col] !== undefined ? row[col] : null)));
        } else {
            rows = list.map((value, index) => [String(index), value]);
        }

        return this.send("table", {
            ...(label ? { with_label: { label } } : {}),
            table: {
                name: label || "Table",
                columns,
                rows
            }
        });
    },

    tableV2(data: any = {}, label: string = ''): _LaraDumps {
        const rows = Array.isArray(data)
            ? data.map((value, index) => [String(index), value])
            : data && typeof data === "object"
                ? Object.keys(data).map((key) => [key, data[key]])
                : [];

        return this.send("table", {
            ...(label ? { with_label: { label } } : {}),
            table: {
                name: label || "Table",
                columns: [],
                rows
            }
        });
    }
} as _Table;

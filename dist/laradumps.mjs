// \0@oxc-project+runtime@0.161.0/helpers/esm/typeof.js
function e(t) {
	"@babel/helpers - typeof";
	return e = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, e(t);
}
// \0@oxc-project+runtime@0.161.0/helpers/esm/toPrimitive.js
function t(t, n) {
	if (e(t) != "object" || !t) return t;
	var r;
	if (typeof Symbol < "u" && (r = t[Symbol.toPrimitive]) !== void 0) {
		var i = r.call(t, n || "default");
		if (e(i) != "object") return i;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (n === "string" ? String : Number)(t);
}
// \0@oxc-project+runtime@0.161.0/helpers/esm/toPropertyKey.js
function n(n) {
	var r = t(n, "string");
	return e(r) == "symbol" ? r : r + "";
}
// \0@oxc-project+runtime@0.161.0/helpers/esm/defineProperty.js
function r(e, t, r) {
	return (t = n(t)) in e ? Object.defineProperty(e, t, {
		value: r,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = r, e;
}
// \0@oxc-project+runtime@0.161.0/helpers/esm/objectSpread2.js
function i(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function a(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? i(Object(n), !0).forEach(function(t) {
			r(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : i(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
// \0@oxc-project+runtime@0.161.0/helpers/esm/asyncToGenerator.js
function o(e, t, n, r, i, a, o) {
	try {
		var s = e[a](o), c = s.value;
	} catch (e) {
		n(e);
		return;
	}
	s.done ? t(c) : Promise.resolve(c).then(r, i);
}
function s(e) {
	return function() {
		var t = this, n = arguments;
		return new Promise(function(r, i) {
			var a = e.apply(t, n);
			function s(e) {
				o(a, r, i, s, c, "next", e);
			}
			function c(e) {
				o(a, r, i, s, c, "throw", e);
			}
			s(void 0);
		});
	};
}
// src/Benchmark.ts
var c = {
	promise: null,
	benchmark(...e) {
		let t = [], n = typeof e[0] == "object" ? e[0] : e;
		return this.promise = Promise.all(Object.values(n).map((e, r) => {
			let i = Object.keys(n)[r];
			return t[i] = {
				start_time: Date.now(),
				end_time: null,
				total_time: null
			}, new Promise(function() {
				var t = s(function* (t) {
					yield e(t);
				});
				return function(e) {
					return t.apply(this, arguments);
				};
			}()).finally(() => {
				t[i].end_time = Date.now(), t[i].total_time = t[i].end_time - t[i].start_time;
			});
		})).then(() => t).finally(() => {
			this.sendMarks(t);
		}), this;
	},
	sendMarks(e) {
		let t = { Fastest: [] };
		return Object.values(e).forEach((n, r) => {
			var i;
			let a = Object.keys(e)[r];
			isNaN(parseInt(a)) || (a = `Closure ${a}`), ((i = t.Fastest[1]) == null ? n.end_time + 1 : i) > n.end_time && (t.Fastest = [a, n.end_time]), t[a] = [`Start time: ${new Date(n.start_time).toLocaleString()}
                End time: ${new Date(n.end_time).toLocaleString()}
                Total time: ${n.total_time} ms`, n.end_time];
		}), this.tableV2(t, "Benchmark");
	}
}, l = {
	color(e) {
		return this.send("color", { color: { color: e } });
	},
	info() {
		return this.blue();
	},
	success() {
		return this.green();
	},
	warning() {
		return this.orange();
	},
	danger() {
		return this.red();
	},
	red() {
		return this.color("red");
	},
	blue() {
		return this.color("blue");
	},
	green() {
		return this.color("green");
	},
	orange() {
		return this.color("orange");
	},
	dark() {
		return this.color("black");
	}
}, u = (e) => {
	let t = Object.prototype.toString.call(e);
	return t === "[object Map]" ? Object.fromEntries(Array.from(e, ([e, t]) => [String(e), t])) : t === "[object Set]" ? Array.from(e) : t === "[object Error]" ? {
		name: e.name,
		message: e.message,
		stack: e.stack
	} : e;
};
function d(e) {
	let t = [], n = JSON.stringify(e, function(e, n) {
		if (typeof n == "bigint") return `${n}n`;
		if (typeof n == "function") return `[Function ${n.name || "anonymous"}]`;
		if (typeof n == "symbol") return String(n);
		if (typeof n != "object" || !n) return n;
		for (; t.length > 0 && t[t.length - 1][1] !== this;) t.pop();
		if (t.some(([e]) => e === n)) return "[Circular]";
		let r = u(n);
		return t.push([n, r]), r;
	});
	return n == null ? "null" : n;
}
var f = {
	json(e) {
		let t = typeof e == "string" ? e : d(e);
		return this.isValidJson(t) ? this.sendJson(t) : this.dump(t);
	},
	isValidJson(e) {
		try {
			JSON.parse(e);
		} catch (e) {
			return !1;
		}
		return !0;
	},
	sendJson(e) {
		return e = typeof e == "string" ? e : d(e), this.send("json", { json: {
			string: e,
			original_content: e
		} });
	}
}, p = { label(e) {
	return this.send("label", { with_label: { label: e } });
} }, m = {
	s(e) {
		return this.toScreen(e);
	},
	w(e, t = 0) {
		return this.toScreen(e, t);
	},
	toScreen(e, t = 0, n = !1) {
		return this.send("screen", { to_screen: {
			screen_name: e,
			raise_in: t,
			new_window: n
		} });
	},
	toScreenWindow(e, t = 0) {
		return this.toScreen(e, t, !0);
	}
}, h = {
	table(e = [], t = "") {
		let n = Array.isArray(e) ? e : [], r = n.length > 0 && n.every((e) => typeof e == "object" && !!e && !Array.isArray(e)), i = [], o = [];
		return r ? (n.forEach((e) => {
			Object.keys(e).forEach((e) => {
				i.indexOf(e) === -1 && i.push(e);
			});
		}), o = n.map((e) => i.map((t) => e[t] === void 0 ? null : e[t]))) : o = n.map((e, t) => [String(t), e]), this.send("table", a(a({}, t ? { with_label: { label: t } } : {}), {}, { table: {
			name: t || "Table",
			columns: i,
			rows: o
		} }));
	},
	tableV2(e = {}, t = "") {
		let n = Array.isArray(e) ? e.map((e, t) => [String(t), e]) : e && typeof e == "object" ? Object.keys(e).map((t) => [t, e[t]]) : [];
		return this.send("table", a(a({}, t ? { with_label: { label: t } } : {}), {}, { table: {
			name: t || "Table",
			columns: [],
			rows: n
		} }));
	}
}, g = {}, _ = {
	time(e) {
		return this.send("time_track", {
			with_label: { label: e },
			time_track: {
				tracker_id: g[e] = this.makeUUID(),
				time: Date.now() / 1e3,
				label: e
			}
		});
	},
	stopTime(e) {
		let t = Date.now() / 1e3, n = g[e];
		return delete g[e], this.send("time_track", {
			with_label: { label: e },
			time_track: {
				time: t,
				label: e,
				end_time: t,
				tracker_id: n == null ? this.makeUUID() : n
			}
		});
	}
}, v = {
	isJson() {
		return this.send("json_validate", { json_validate: {} });
	},
	validate(e, t, n = !1, r = !1) {
		return this.send("validate", { validate: {
			type: e,
			content: t,
			is_case_sensitive: n,
			is_whole_word: r
		} });
	},
	contains(e, t = !1, n = !1) {
		return this.validate("contains", e, t, n);
	}
}, y = "laradumps-js", b = [
	"label",
	"color",
	"screen"
], x = (e, t) => e && typeof e == "object" ? e[t] : void 0, S = (e, t) => typeof e == "string" ? e.slice(0, t) : e, C = (e) => {
	let t = {};
	return Object.keys(e).forEach((n) => {
		e[n] !== void 0 && e[n] !== null && e[n] !== "" && (t[n] = e[n]);
	}), t;
};
function w(e, t = {}) {
	return {
		v: 5,
		client: y,
		project: C({
			path: t.application_path,
			workdir: t.workdir,
			wsl: t.wsl_config,
			separator: "/"
		}),
		items: e
	};
}
var T = {
	time_track: ["time"],
	validate: ["check", "contains"],
	json_validate: ["check", "json"]
};
function E(e) {
	var t, n;
	let r = typeof e.type == "string" ? e.type : "dump", i = e.id;
	if (b.indexOf(r) !== -1) {
		var o, s, c;
		let t = r === "label" ? { label: S(String((o = x(e.with_label, "label")) == null ? "" : o), 400) } : r === "color" ? { color: S(String((s = (c = x(e.color, "color")) == null ? e.color : c) == null ? "" : s), 40) } : C({
			screen: S(x(e.to_screen, "screen_name") || "home", 120),
			raise: x(e.to_screen, "raise_in") ? !0 : void 0,
			window: x(e.to_screen, "new_window") ? !0 : void 0
		});
		return {
			id: `${i}:${r}`,
			type: "patch",
			body: {
				ref: i,
				set: t
			}
		};
	}
	let l = e.ide_handle, u = x(l, "real_path"), d = x(e.to_screen, "screen_name"), f = C({
		screen: d === "home" ? void 0 : S(d, 120),
		label: S(x(e.with_label, "label"), 400),
		raise: e.auto_invoke_app ? !0 : void 0,
		window: x(e.to_screen, "new_window") ? !0 : void 0
	}), [p, m] = (t = T[r]) == null ? [r] : t, h = (n = e[r]) == null ? null : n;
	return C({
		id: i,
		type: p,
		at: Date.now(),
		trace: e.request_id,
		src: u ? {
			file: u,
			line: Number(x(l, "line")) || 0
		} : void 0,
		ui: Object.keys(f).length > 0 ? f : void 0,
		body: m ? a({ kind: m }, h && typeof h == "object" ? h : {}) : h
	});
}
// src/LaraDumps.ts
var D = "http://127.0.0.1:9191", O = !1, k = Promise.resolve(), A = /\/(?:laradumps-js\/(?:index\.js|src\/)|laradumps(?:\.min)?\.m?js)/, j = /((?:https?:\/\/|file:\/\/|\/)[^\s)]+):(\d+):(\d+)/, M = a(a(a(a(a(a(a(a(a({
	instanceId: null,
	requestId: null,
	server: null,
	params: [],
	generateIds() {
		var e, t;
		return this.server = (e = (t = globalThis.CONFIG_LARADUMPS) == null ? void 0 : t.host) == null ? D : e, this.instanceId = this.makeUUID(), this.requestId = this.makeUUID(), this;
	},
	makeUUID() {
		let e = globalThis.crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16));
		e[6] = e[6] & 15 | 64, e[8] = e[8] & 63 | 128;
		let t = Array.prototype.map.call(e, (e) => (e + 256).toString(16).slice(1)).join("");
		return `${t.slice(0, 8)}-${t.slice(8, 12)}-${t.slice(12, 16)}-${t.slice(16, 20)}-${t.slice(20)}`;
	}
}, l), m), p), _), h), f), v), c), {}, {
	clear() {
		return this.send("clear", { clear: {} });
	},
	die() {
		throw Error("Exception to stop the execution!");
	},
	label(e) {
		return this.send("label", { with_label: { label: e } });
	},
	dump(e) {
		let t = e === null ? "null" : typeof e;
		if (t === "object" || t === "string" && /^\s*[\[{]/.test(e) && this.isValidJson(e)) return this.json(e);
		let n = t === "function" ? `[Function ${e.name || "anonymous"}]` : [
			"bigint",
			"symbol",
			"undefined"
		].indexOf(t) === -1 ? e : String(e);
		return this.send("dump", { dump: {
			dump: n,
			original_content: n,
			variable_type: t
		} });
	},
	send(e, t) {
		var n, r, i, o, s, c, l;
		let u = this.getStackTrace(), f;
		if (u != null && u.file) {
			if (/^https?:\/\//i.test(u.file) || /^file:\/\//i.test(u.file)) try {
				f = new URL(u.file).pathname;
			} catch (e) {
				f = u.file;
			}
			else f = u.file;
		}
		let p = (n = f) == null ? "Browser" : n, m = (r = globalThis.CONFIG_LARADUMPS) == null ? {} : r, h = a({
			id: this.instanceId,
			request_id: this.requestId,
			application_path: (i = m.application_path) == null ? "" : i,
			auto_invoke_app: m.auto_invoke_app,
			ide_handle: {
				separator: "/",
				line: u == null ? void 0 : u.line,
				real_path: p,
				class_name: (o = p.split(/[\\/]/).pop()) == null ? "Browser" : o,
				project_path: (s = p.split(/[\\/]/).slice(0, -1).join("/")) == null ? "Browser" : s,
				workdir: m.workdir,
				wsl_config: m.wsl_config
			},
			type: e,
			with_label: { label: "" },
			to_screen: {
				screen_name: "home",
				raise_in: 0,
				new_window: !1
			},
			extra: {},
			code_snippet: ""
		}, t), g = { "Content-Type": "application/json" };
		m.token && (g["X-LaraDumps-Token"] = m.token);
		let _ = (c = (l = this.server) == null ? m.host : l) == null ? D : c, v = (e, t) => fetch(`${_}${e}`, {
			method: "POST",
			headers: g,
			body: d(t)
		}), y = () => v("/api/dumps", h);
		return k = k.then(() => O ? y() : v("/v5/ingest", w([E(h)], m)).then((e) => e.status === 404 ? (O || console.warn("LaraDumps: app without /v5/ingest, sending v4 to /api/dumps. Update the app."), O = !0, y()) : e)).catch((e) => {
			console.error("LaraDumps:", e);
		}), this;
	},
	getStackTrace() {
		var e;
		let t = (/* @__PURE__ */ Error()).stack, n = { stack: t }, r = t ? t.split("\n") : [], i = (e = r[1]) == null || (e = e.match(j)) == null ? void 0 : e[1], a = r.slice(2).find((e) => {
			var t;
			let n = (t = e.match(j)) == null ? void 0 : t[1];
			return n !== void 0 && n !== i && !A.test(n);
		});
		if (t && t.includes("[Alpine]")) {
			var o;
			r = r.filter((e) => e.includes("[Alpine]")), a = (o = r[0]) == null ? void 0 : o.split("),")[0];
		}
		let s = a == null ? void 0 : a.match(j);
		if (s) {
			let [e, t, r, i] = s;
			n.file = t, n.line = r, n.column = i;
		}
		return n;
	}
});
// index.js
function N(...e) {
	let t = a({}, M).generateIds();
	return e.forEach((e) => t.dump(e)), t;
}
function P(...e) {
	return N(...e).die();
}
function F(e) {
	return new Promise((t) => setTimeout(t, e));
}
function I({ port: e = 9191, host: t = "127.0.0.1", auto_invoke_app: n = !1, workdir: r = "", wsl_config: i = "", application_path: a = "", token: o = "" } = {}) {
	globalThis.CONFIG_LARADUMPS = {
		host: `http://${t}:${e}`,
		auto_invoke_app: n,
		workdir: r,
		wsl_config: i,
		application_path: a,
		token: o
	};
}
globalThis.ds = N, globalThis.dsd = P, globalThis._sleep = F, globalThis.CONFIG_LARADUMPS = {
	host: "http://127.0.0.1:9191",
	auto_invoke_app: !1,
	workdir: "",
	wsl_config: "",
	application_path: "",
	token: ""
};
var L = M;
globalThis.LaraDumps = M;
export { I as configure, L as default, N as ds, P as dsq, F as sleep };

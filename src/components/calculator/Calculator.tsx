"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { useWindowManager } from "@/context/WindowManagerContext";
import styles from "./Calculator.module.css";

type Operator = "+" | "−" | "×" | "÷";
type State = {
  display: string;
  stored: number | null;
  operator: Operator | null;
  fresh: boolean;
  last: { operator: Operator; operand: number } | null;
};

const initial: State = { display: "0", stored: null, operator: null, fresh: true, last: null };
const operators: Operator[] = ["+", "−", "×", "÷"];

function calculate(a: number, operator: Operator, b: number) {
  switch (operator) {
    case "+": return a + b;
    case "−": return a - b;
    case "×": return a * b;
    case "÷": return b === 0 ? NaN : a / b;
  }
}

function resultText(value: number) {
  if (!Number.isFinite(value)) return "Error";
  return String(Number(value.toPrecision(12)));
}

function reducer(state: State, key: string): State {
  if (key === "AC" || state.display === "Error" && key === "C") return initial;
  if (key === "C") return { ...state, display: "0", fresh: true, last: null };
  if (state.display === "Error") state = initial;
  if (/^\d$/.test(key) || key === ".") {
    const current = state.fresh ? "0" : state.display;
    if (key === "." && current.includes(".")) return state;
    if (current.replace(/[-.]/g, "").length >= 12 && key !== ".") return state;
    const display = key === "." ? current + "." : current === "0" ? key : current + key;
    return { ...state, display, fresh: false, last: null };
  }
  if (key === "±" || key === "%") {
    const value = Number(state.display);
    return { ...state, display: resultText(key === "±" ? -value : value / 100), fresh: false };
  }
  if (key === "⌫") {
    if (state.fresh) return state;
    const display = state.display.slice(0, -1);
    return { ...state, display: !display || display === "-" ? "0" : display, last: null };
  }
  if (operators.includes(key as Operator)) {
    const value = state.operator && state.stored !== null && !state.fresh
      ? calculate(state.stored, state.operator, Number(state.display))
      : Number(state.display);
    return { display: resultText(value), stored: value, operator: key as Operator, fresh: true, last: null };
  }
  if (key === "=") {
    const op = state.operator ?? state.last?.operator;
    const operand = state.operator ? Number(state.display) : state.last?.operand;
    if (!op || operand === undefined) return state;
    const value = calculate(state.operator ? state.stored! : Number(state.display), op, operand);
    return { display: resultText(value), stored: null, operator: null, fresh: true, last: { operator: op, operand } };
  }
  return state;
}

const keys = ["AC", "±", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "0", ".", "="];
const labels: Record<string, string> = { "±": "Change sign", "%": "Percent", "÷": "Divide", "×": "Multiply", "−": "Subtract", "+": "Add", "=": "Equals", ".": "Decimal point" };
const keyboardKeys: Record<string, string> = { Enter: "=", "=": "=", "*": "×", "/": "÷", "-": "−", "+": "+", "%": "%", ".": ".", Backspace: "⌫", Escape: "AC", Delete: "AC" };

export default function Calculator() {
  const { windows, activeAppId, closeApp, minimizeApp, toggleMaximizeApp, restoreApp } = useWindowManager();
  const windowState = windows.calculator;
  const [state, dispatch] = useReducer(reducer, initial);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!windowState?.isOpen || windowState.isMinimized || activeAppId !== "calculator") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = /^\d$/.test(event.key) ? event.key : keyboardKeys[event.key];
      if (key) {
        event.preventDefault();
        dispatch(key);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [windowState?.isOpen, windowState?.isMinimized, activeAppId]);

  if (!windowState?.isOpen || windowState.isMinimized) return null;

  return (
    <div
      ref={panel} data-window-id={"calculator"}
      role="region"
      aria-label="Calculator"
      className={`mac-desktop-window ${styles.window} ${windowState.isMaximized ? styles.maximized : ""}`}
      style={{ zIndex: windowState.zIndex, translate: windowState.isMaximized ? undefined : `${offset.x}px ${offset.y}px` }}
      onPointerDown={() => { if (activeAppId !== "calculator") restoreApp("calculator"); }}
    >
      <div
        className={styles.titlebar}
        onDoubleClick={() => toggleMaximizeApp("calculator")}
        onPointerDown={(event) => {
          if (event.button !== 0 || (event.target as HTMLElement).closest("button") || windowState.isMaximized) return;
          const rect = panel.current?.getBoundingClientRect();
          if (!rect) return;
          drag.current = { x: event.clientX, y: event.clientY, startX: offset.x, startY: offset.y };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!drag.current || !panel.current) return;
          const rect = panel.current.getBoundingClientRect();
          const dx = event.clientX - drag.current.x;
          const dy = event.clientY - drag.current.y;
          const nextX = drag.current.startX + dx;
          const nextY = drag.current.startY + dy;
          const deltaX = nextX - offset.x;
          const deltaY = nextY - offset.y;
          if (rect.left + deltaX < 0 || rect.right + deltaX > window.innerWidth ||
              rect.top + deltaY < 28 || rect.top + deltaY > window.innerHeight - 45) return;
          setOffset({ x: nextX, y: nextY });
        }}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
      >
        <div className={styles.traffic}>
          <button type="button" aria-label="Close Calculator" onClick={() => closeApp("calculator")} />
          <button type="button" aria-label="Minimize Calculator" onClick={() => minimizeApp("calculator")} />
          <button type="button" aria-label="Zoom Calculator" onClick={() => toggleMaximizeApp("calculator")} />
        </div>
        <span>Calculator</span>
      </div>
      <div className={styles.body}>
        <output className={styles.display} aria-live="polite" aria-label="Calculator display">
          {state.display}
        </output>
        <div className={styles.keypad}>
          {keys.map((key) => {
            const utility = ["AC", "±", "%"].includes(key);
            const operation = operators.includes(key as Operator) || key === "=";
            const shown = key === "AC" && (!state.fresh || state.operator || state.last) ? "C" : key;
            return (
              <button
                key={key}
                type="button"
                aria-label={shown === "C" ? "Clear entry" : labels[key] ?? key}
                aria-pressed={operators.includes(key as Operator) ? state.operator === key : undefined}
                className={[styles.key, utility ? styles.utility : operation ? styles.operation : "",
                  key === "0" ? styles.zero : "", state.operator === key ? styles.selected : ""].join(" ")}
                onClick={() => dispatch(shown)}
              >{shown}</button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

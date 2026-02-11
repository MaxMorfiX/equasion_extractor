// ==UserScript==
// @name         Equasion Extracter (Fully Enhanced)
// @namespace    http://tampermonkey.net/
// @version      2026-02-12
// @description  Extracts equations from MathML/SVG – handles nested powers, text nodes, roots, matrices, and more!
// @author       MaxMorfiX
// @match        https://justclass.com.ua/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=justclass.com.ua
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    // ----- CONFIGURATION -----
    const HOTKEY_KEY = 'C';
    const HOTKEY_CTRL = false;
    const HOTKEY_SHIFT = false;
    const HOTKEY_ALT = false;
    const HOTKEY_META = false;

    const MATCHING_RULES = {
        strict: {
            requireStroke: true, requireFill: true, requireStrokeWidth: true, requireTransform: true,
            strokeValue: 'currentColor', fillValue: 'currentColor', transformMustContain: 'scale',
            mustHaveMathNode: true
        },
        flexible: {
            requireStroke: true, requireFill: true, requireStrokeWidth: false, requireTransform: true,
            strokeValue: null, fillValue: null, transformMustContain: null,
            mustHaveMathNode: true
        },
        minimal: {
            requireStroke: false, requireFill: false, requireStrokeWidth: false, requireTransform: false,
            strokeValue: null, fillValue: null, transformMustContain: null,
            mustHaveMathNode: true
        }
    };
    const CURRENT_RULE = MATCHING_RULES.flexible;

    // ----- SYMBOL MAP (unchanged – full set) -----
    const symbolMap = {
        '28': '(', '29': ')', '2B': '+', '2212': '-', '2213': '∓',
        '2D': '-', 'D7': '×', 'F7': '÷', 'B1': '±', '22C5': '⋅',
        '3C': '<', '3D': '=', '3E': '>', '2260': '≠', '2264': '≤',
        '2265': '≥', '2248': '≈', '223C': '~',
        '2208': '∈', '2209': '∉', '220B': '∋', '220C': '∌',
        '2282': '⊂', '2286': '⊆', '2283': '⊃', '2287': '⊇',
        '2229': '∩', '222A': '∪', '2205': '∅', '221D': '∝',
        '2211': '∑', '220F': '∏', '222B': '∫', '222C': '∬',
        '222E': '∮', '221E': '∞', '2202': '∂', '2207': '∇',
        '2200': '∀', '2203': '∃', '22A5': '⊥', '22A4': '⊤',
        '2227': '∧', '2228': '∨', '22BB': '⊻', 'AC': '¬',
        '21D2': '⇒', '2192': '→', '2190': '←', '2194': '↔',
        '391': 'Α', '392': 'Β', '393': 'Γ', '394': 'Δ',
        '395': 'Ε', '396': 'Ζ', '397': 'Η', '398': 'Θ',
        '399': 'Ι', '39A': 'Κ', '39B': 'Λ', '39C': 'Μ',
        '39D': 'Ν', '39E': 'Ξ', '39F': 'Ο', '3A0': 'Π',
        '3A1': 'Ρ', '3A3': 'Σ', '3A4': 'Τ', '3A5': 'Υ',
        '3A6': 'Φ', '3A7': 'Χ', '3A8': 'Ψ', '3A9': 'Ω',
        '3B1': 'α', '3B2': 'β', '3B3': 'γ', '3B4': 'δ',
        '3B5': 'ε', '3B6': 'ζ', '3B7': 'η', '3B8': 'θ',
        '3B9': 'ι', '3BA': 'κ', '3BB': 'λ', '3BC': 'μ',
        '3BD': 'ν', '3BE': 'ξ', '3BF': 'ο', '3C0': 'π',
        '3C1': 'ρ', '3C3': 'σ', '3C4': 'τ', '3C5': 'υ',
        '3C6': 'φ', '3C7': 'χ', '3C8': 'ψ', '3C9': 'ω',
        '1D434': '𝐴', '1D435': '𝐵', '1D436': '𝐶', '1D437': '𝐷',
        '1D438': '𝐸', '1D439': '𝐹', '1D43A': '𝐺', '1D43B': '𝐻',
        '1D43C': '𝐼', '1D43D': '𝐽', '1D43E': '𝐾', '1D43F': '𝐿',
        '1D440': '𝑀', '1D441': '𝑁', '1D442': '𝑂', '1D443': '𝑃',
        '1D444': '𝑄', '1D445': '𝑅', '1D446': '𝑆', '1D447': '𝑇',
        '1D448': '𝑈', '1D449': '𝑉', '1D44A': '𝑊', '1D44B': '𝑋',
        '1D44C': '𝑌', '1D44D': '𝑍', '1D44E': '𝑎', '1D44F': '𝑏',
        '1D450': '𝑐', '1D451': '𝑑', '1D452': '𝑒', '1D453': '𝑓',
        '1D454': '𝑔', '1D456': '𝑖', '1D457': '𝑗', '1D458': '𝑘',
        '1D459': '𝑙', '1D45A': '𝑚', '1D45B': '𝑛', '1D45C': '𝑜',
        '1D45D': '𝑝', '1D45E': '𝑞', '1D45F': '𝑟', '1D460': '𝑠',
        '1D461': '𝑡', '1D462': '𝑢', '1D463': '𝑣', '1D464': '𝑤',
        '1D465': '𝑥', '1D466': '𝑦', '1D467': '𝑧',
        '30': '0', '31': '1', '32': '2', '33': '3', '34': '4',
        '35': '5', '36': '6', '37': '7', '38': '8', '39': '9',
        '6C': 'l', '6F': 'o', '67': 'g',
        '3B': ';', '2C': ',', '2E': '.'
    };

    // ----- Helper: convert hex code to character -----
    function hexToChar(hex) {
        if (symbolMap[hex]) return symbolMap[hex];
        try {
            const cp = parseInt(hex, 16);
            if (!isNaN(cp) && cp >= 0x20 && cp <= 0x10FFFF) return String.fromCodePoint(cp);
        } catch (e) {}
        return '';
    }

    // ----- Helper: check if expression is "simple" (single number/variable) -----
    function isSimpleExpression(expr) {
        return /^[0-9a-zA-Zα-ωΑ-Ω𝑥𝑦𝑧]$/.test(expr);
    }

    // ----- Helper: wrap complex expressions in parentheses -----
    function wrapIfComplex(expr) {
        if (!expr) return '';
        if (isSimpleExpression(expr)) return expr;
        return '(' + expr + ')';
    }

    // ----- Helper: extract text from a node (handles <use> and <text>) -----
    function extractTextFromNode(node) {
        if (!node) return '';
        // Try <use> elements first
        const useElements = node.querySelectorAll('use');
        if (useElements.length > 0) {
            return Array.from(useElements)
                .map(use => hexToChar(use.getAttribute('data-c') || ''))
                .join('');
        }
        // Try <text> elements (direct text content)
        const textElements = node.querySelectorAll('text');
        if (textElements.length > 0) {
            return Array.from(textElements)
                .map(text => text.textContent || '')
                .join('');
        }
        // If the node itself is a text node?
        if (node.nodeType === Node.TEXT_NODE) {
            return node.textContent || '';
        }
        return '';
    }

    // ----- Filter <g> elements by criteria -----
    function matchesCriteria(g) {
        const stroke = g.getAttribute('stroke');
        const fill = g.getAttribute('fill');
        const strokeWidth = g.getAttribute('stroke-width');
        const transform = g.getAttribute('transform');
        const rule = CURRENT_RULE;

        if (rule.requireStroke && !stroke) return false;
        if (rule.requireFill && !fill) return false;
        if (rule.requireStrokeWidth && !strokeWidth) return false;
        if (rule.requireTransform && !transform) return false;

        if (rule.strokeValue && stroke !== rule.strokeValue) return false;
        if (rule.fillValue && fill !== rule.fillValue) return false;
        if (rule.transformMustContain && transform && !transform.includes(rule.transformMustContain)) return false;
        if (rule.mustHaveMathNode && !g.querySelector('[data-mml-node="math"]')) return false;

        return true;
    }

    // ----- Find math node (handles nested) -----
    function findMathNode(element) {
        return element.querySelector('[data-mml-node="math"]') ||
               (element.getAttribute('data-mml-node') === 'math' ? element : null);
    }

    // ----- Core recursive extractor -----
    function extractFromNode(node) {
        if (!node) return '';

        const nodeType = node.getAttribute('data-mml-node');
        if (!nodeType) {
            // Unmarked container – just recurse children
            return Array.from(node.children).map(child => extractFromNode(child)).join('');
        }

        const children = Array.from(node.children);
        let result = '';

        switch (nodeType) {
            // ----- Basic tokens (numbers, identifiers, operators) -----
            case 'mi':
            case 'mn':
            case 'mo':
                result = extractTextFromNode(node);
                break;

            // ----- Subscript -----
            case 'msub':
                if (children.length >= 2) {
                    const base = extractFromNode(children[0]);
                    const sub = extractFromNode(children[1]);
                    result = base + '_' + wrapIfComplex(sub); // subscript often needs parentheses? Usually not, but safe.
                }
                break;

            // ----- Superscript (power) – FIXED: wraps complex exponents in parentheses -----
            case 'msup':
                if (children.length >= 2) {
                    const base = extractFromNode(children[0]);
                    const exponent = extractFromNode(children[1]);
                    result = base + '^' + wrapIfComplex(exponent);
                }
                break;

            // ----- Fenced content (parentheses) -----
            case 'mfenced':
                result = '(';
                for (let i = 0; i < children.length; i++) {
                    const child = children[i];
                    const childType = child.getAttribute('data-mml-node');
                    // Skip explicit parentheses (they are added by us)
                    if (childType !== 'mo' ||
                        (childType === 'mo' && !child.querySelector('use[data-c="28"]') && !child.querySelector('use[data-c="29"]'))) {
                        result += extractFromNode(child);
                    }
                }
                result += ')';
                break;

            // ----- Fraction -----
            case 'mfrac':
                if (children.length >= 2) {
                    const num = extractFromNode(children[0]);
                    const den = extractFromNode(children[1]);
                    result = num + '/' + den;
                }
                break;

            // ----- Square root -----
            case 'msqrt':
                result = '√(';
                for (const child of children) result += extractFromNode(child);
                result += ')';
                break;

            // ----- Root (with index) e.g. \sqrt[3]{x} -----
            case 'mroot':
                if (children.length >= 2) {
                    const base = extractFromNode(children[0]);
                    const index = extractFromNode(children[1]);
                    // Output as root[index](base) or superscript notation
                    result = index + '√(' + base + ')'; // e.g. 3√(x)
                }
                break;

            // ----- Tables / Matrices -----
            case 'mtable':
                // Simple linearized output: rows separated by "; ", cells by ", "
                const rows = [];
                for (const row of children) {
                    if (row.getAttribute('data-mml-node') === 'mtr' || row.getAttribute('data-mml-node') === 'mlabeledtr') {
                        const cells = [];
                        for (const cell of row.children) {
                            if (cell.getAttribute('data-mml-node') === 'mtd') {
                                cells.push(extractFromNode(cell));
                            }
                        }
                        rows.push(cells.join(', '));
                    }
                }
                result = rows.join('; ');
                break;

            // ----- Enclosures (boxed, circled, etc.) – ignore the enclosure, keep content -----
            case 'menclose':
                for (const child of children) result += extractFromNode(child);
                break;

            // ----- Spacing / style wrappers – just recurse -----
            case 'mrow':
            case 'math':
            case 'mstyle':
            case 'semantics':
            case 'mphantom':
            case 'mpadded':
                for (const child of children) result += extractFromNode(child);
                break;

            // ----- Default: unknown – still try children -----
            default:
                for (const child of children) result += extractFromNode(child);
                break;
        }

        return result;
    }

    // ----- Optimize a single equation -----
    function optimizeEquation(raw) {
        return raw
            .replace(/log(\d+)/g, 'log_$1')
            .replace(/log_(\d+)\(/g, 'log_$1(')
            .replace(/(\d+\/\d+)(log|ln|sin|cos|tan|arcsin|arccos|arctan|sqrt)/g, '($1)$2')
            .replace(/(\d+\/\d+)([a-zA-Zα-ωΑ-Ω𝑥𝑦𝑧])/g, '($1)$2')
            .replace(/([<>≤≥=∈∉∪∩⇒→←↔])/g, ' $1 ')
            .replace(/([±∓])(?!\s)/g, ' $1 ')
            .replace(/(?<!\d)([+\-])(?=\s*\d)/g, ' $1')
            .replace(/;/g, '; ')
            .replace(/\s+/g, ' ')
            .replace(/\s*,\s*/g, ', ')
            .replace(/\s*;\s*/g, '; ')
            .replace(/\s*\)\s*/g, ')')
            .replace(/\s*\(\s*/g, '(')
            .replace(/\s*∪\s*/g, ' ∪ ')
            .replace(/\s*∈\s*/g, ' ∈ ')
            .replace(/\s*⇒\s*/g, ' ⇒ ')
            .trim();
    }

    // ----- Main extraction function -----
    function extractAndOptimizeEquations() {
        // First pass: look for <g> that match criteria
        let gElements = Array.from(document.querySelectorAll('g')).filter(matchesCriteria);

        // Fallback: if none, try to find <g> parents of math nodes
        if (gElements.length === 0) {
            const mathNodes = Array.from(document.querySelectorAll('[data-mml-node="math"]'));
            if (mathNodes.length === 0) return { equations: [], count: 0, message: "No equations found." };

            const parentGs = mathNodes
                .map(m => m.closest('g')) // much simpler!
                .filter(g => g !== null)
                .filter((g, i, a) => a.indexOf(g) === i);
            if (parentGs.length === 0) return { equations: [], count: 0, message: "No equations found." };

            const equations = mathNodes.map(m => optimizeEquation(extractFromNode(m))).filter(e => e);
            return { equations, count: equations.length, message: `Found ${equations.length} equation(s) (fallback method)` };
        }

        // Normal extraction from matched <g> elements
        const equations = gElements.map(g => {
            const math = findMathNode(g);
            return math ? optimizeEquation(extractFromNode(math)) : null;
        }).filter(e => e);

        return { equations, count: equations.length, message: `Found ${equations.length} equation(s)` };
    }

    // ----- Notification -----
    function showNotification(msg, type = 'info') {
        const notif = document.createElement('div');
        notif.textContent = msg;
        notif.style.cssText = `
            position: fixed; top: 20px; right: 20px; z-index: 999999;
            background: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : '#2196F3'};
            color: white; padding: 15px 20px; border-radius: 5px;
            font-family: Arial, sans-serif; font-size: 14px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            animation: fadeInOut 3s ease-in-out; max-width: 300px;
        `;
        const style = document.createElement('style');
        style.textContent = `
            @keyframes fadeInOut {
                0% { opacity: 0; transform: translateY(-20px); }
                10% { opacity: 1; transform: translateY(0); }
                90% { opacity: 1; transform: translateY(0); }
                100% { opacity: 0; transform: translateY(-20px); }
            }
        `;
        document.head.appendChild(style);
        document.body.appendChild(notif);
        setTimeout(() => {
            if (notif.parentNode) notif.remove();
            if (style.parentNode) style.remove();
        }, 3000);
    }

    // ----- Clipboard copy -----
    function copyToClipboard(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
            document.execCommand('copy');
            ta.remove();
            return true;
        } catch (err) {
            ta.remove();
            return false;
        }
    }

    // ----- Hotkey handler -----
    function handleHotkey(e) {
        const keyMatch = e.key.toUpperCase() === HOTKEY_KEY.toUpperCase();
        const ctrlMatch = !HOTKEY_CTRL || e.ctrlKey;
        const shiftMatch = !HOTKEY_SHIFT || e.shiftKey;
        const altMatch = !HOTKEY_ALT || e.altKey;
        const metaMatch = !HOTKEY_META || e.metaKey;

        if (keyMatch && ctrlMatch && shiftMatch && altMatch && metaMatch) {
            e.preventDefault();
            e.stopPropagation();

            const result = extractAndOptimizeEquations();

            if (result.count === 0) {
                showNotification(result.message, 'info');
                return;
            }

            const text = result.equations.join('\n');
            const copied = copyToClipboard(text);

            if (copied) {
                showNotification(`✅ ${result.message} Copied to clipboard!`, 'success');
                console.log('=== Extracted Equations ===\n' + text + '\n===========================');
            } else {
                showNotification(`❌ ${result.message} Failed to copy. Check console.`, 'error');
                console.log('=== Extracted Equations ===\n' + text + '\n===========================');
            }
        }
    }

    // ----- Init -----
    document.addEventListener('keydown', handleHotkey, true);
    console.log(`Equation Extractor loaded. Rule: ${Object.keys(MATCHING_RULES).find(k => MATCHING_RULES[k] === CURRENT_RULE)}`);
    console.log(`Press ${HOTKEY_CTRL ? 'Ctrl+' : ''}${HOTKEY_SHIFT ? 'Shift+' : ''}${HOTKEY_KEY} to extract.`);
    setTimeout(() => showNotification(`Equation Extractor ready. Press ${HOTKEY_CTRL ? 'Ctrl+' : ''}${HOTKEY_SHIFT ? 'Shift+' : ''}${HOTKEY_KEY}`, 'info'), 1000);
})();
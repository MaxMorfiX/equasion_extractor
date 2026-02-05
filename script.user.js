// ==UserScript==
// @name         Task Extracter
// @namespace    http://tampermonkey.net/
// @version      2026-02-05
// @description  try to take over the world!
// @author       You
// @match        https://justclass.com.ua/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=justclass.com.ua
// @grant        none
// ==/UserScript==
// ==UserScript==

(function() {
    'use strict';

    // Configuration - change key combination here
    const HOTKEY_KEY = 'C'; // The key to press
    const HOTKEY_CTRL = false; // Require Ctrl key
    const HOTKEY_SHIFT = false; // Require Shift key
    const HOTKEY_ALT = false; // Require Alt key
    const HOTKEY_META = false; // Require Cmd/Win key

        // More flexible matching - can be adjusted
    const MATCHING_RULES = {
        // Option 1: Strict matching (original)
        strict: {
            requireStroke: true,
            requireFill: true,
            requireStrokeWidth: true,
            requireTransform: true,
            strokeValue: 'currentColor',
            fillValue: 'currentColor',
            transformMustContain: 'scale',
            mustHaveMathNode: true
        },
        // Option 2: More flexible matching
        flexible: {
            requireStroke: true,
            requireFill: true,
            requireStrokeWidth: false, // stroke-width might be missing or different
            requireTransform: true,
            strokeValue: null, // Any value
            fillValue: null, // Any value
            transformMustContain: null, // Any transform or none
            mustHaveMathNode: true
        },
        // Option 3: Minimal matching (catches most math elements)
        minimal: {
            requireStroke: false,
            requireFill: false,
            requireStrokeWidth: false,
            requireTransform: false,
            strokeValue: null,
            fillValue: null,
            transformMustContain: null,
            mustHaveMathNode: true // Still need math content
        }
    };

    // Choose which rule to use
    const CURRENT_RULE = MATCHING_RULES.flexible; // Change to 'strict', 'flexible', or 'minimal'

    // Symbol mapping for common mathematical characters
    const symbolMap = {
        // Basic math operators
        '28': '(', '29': ')', '2B': '+', '2212': '-', '2213': '∓',
        '2D': '-', 'D7': '×', 'F7': '÷', 'B1': '±', '22C5': '⋅',

        // Comparison operators
        '3C': '<', '3D': '=', '3E': '>', '2260': '≠', '2264': '≤',
        '2265': '≥', '2248': '≈', '223C': '~',

        // Set theory
        '2208': '∈', '2209': '∉', '220B': '∋', '220C': '∌',
        '2282': '⊂', '2286': '⊆', '2283': '⊃', '2287': '⊇',
        '2229': '∩', '222A': '∪', '2205': '∅', '221D': '∝',

        // Calculus and functions
        '2211': '∑', '220F': '∏', '222B': '∫', '222C': '∬',
        '222E': '∮', '221E': '∞', '2202': '∂', '2207': '∇',

        // Logic and arrows
        '2200': '∀', '2203': '∃', '22A5': '⊥', '22A4': '⊤',
        '2227': '∧', '2228': '∨', '22BB': '⊻', 'AC': '¬',
        '21D2': '⇒', '2192': '→', '2190': '←', '2194': '↔',

        // Greek letters (uppercase)
        '391': 'Α', '392': 'Β', '393': 'Γ', '394': 'Δ',
        '395': 'Ε', '396': 'Ζ', '397': 'Η', '398': 'Θ',
        '399': 'Ι', '39A': 'Κ', '39B': 'Λ', '39C': 'Μ',
        '39D': 'Ν', '39E': 'Ξ', '39F': 'Ο', '3A0': 'Π',
        '3A1': 'Ρ', '3A3': 'Σ', '3A4': 'Τ', '3A5': 'Υ',
        '3A6': 'Φ', '3A7': 'Χ', '3A8': 'Ψ', '3A9': 'Ω',

        // Greek letters (lowercase)
        '3B1': 'α', '3B2': 'β', '3B3': 'γ', '3B4': 'δ',
        '3B5': 'ε', '3B6': 'ζ', '3B7': 'η', '3B8': 'θ',
        '3B9': 'ι', '3BA': 'κ', '3BB': 'λ', '3BC': 'μ',
        '3BD': 'ν', '3BE': 'ξ', '3BF': 'ο', '3C0': 'π',
        '3C1': 'ρ', '3C3': 'σ', '3C4': 'τ', '3C5': 'υ',
        '3C6': 'φ', '3C7': 'χ', '3C8': 'ψ', '3C9': 'ω',

        // Mathematical italic characters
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

        // Digits
        '30': '0', '31': '1', '32': '2', '33': '3', '34': '4',
        '35': '5', '36': '6', '37': '7', '38': '8', '39': '9',

        // Letters (for log)
        '6C': 'l', '6F': 'o', '67': 'g',

        // Punctuation
        '3B': ';', '2C': ',', '2E': '.'
    };

    // Helper function to convert hex code to character
    function hexToChar(hex) {
        if (symbolMap[hex]) {
            return symbolMap[hex];
        }

        try {
            const codePoint = parseInt(hex, 16);
            if (isNaN(codePoint)) {
                return '';
            }

            if (codePoint >= 0x20 && codePoint <= 0x10FFFF) {
                return String.fromCodePoint(codePoint);
            }
            return '';
        } catch (e) {
            return '';
        }
    }

    // Check if a <g> element matches our criteria
    function matchesCriteria(g) {
        const stroke = g.getAttribute('stroke');
        const fill = g.getAttribute('fill');
        const strokeWidth = g.getAttribute('stroke-width');
        const transform = g.getAttribute('transform');

        const rule = CURRENT_RULE;

        // Check required attributes
        if (rule.requireStroke && !stroke) return false;
        if (rule.requireFill && !fill) return false;
        if (rule.requireStrokeWidth && !strokeWidth) return false;
        if (rule.requireTransform && !transform) return false;

        // Check specific values if required
        if (rule.strokeValue && stroke !== rule.strokeValue) return false;
        if (rule.fillValue && fill !== rule.fillValue) return false;
        if (rule.transformMustContain && transform && !transform.includes(rule.transformMustContain)) return false;

        // Check for math content
        if (rule.mustHaveMathNode) {
            // Look for math node at any depth
            const mathNode = g.querySelector('[data-mml-node="math"]');
            if (!mathNode) return false;
        }

        return true;
    }

    // Find math node within an element (handles nested structures)
    function findMathNode(element) {
        // First try direct child
        const directMath = element.querySelector('[data-mml-node="math"]');
        if (directMath) return directMath;

        // If element itself is a math node
        if (element.getAttribute('data-mml-node') === 'math') {
            return element;
        }

        // Look deeper
        return element.querySelector('[data-mml-node="math"]');
    }

    // Function to extract text from a node
    function extractFromNode(node) {
        if (!node) return '';

        const nodeType = node.getAttribute('data-mml-node');
        if (!nodeType) {
            // If no node type, check children
            let result = '';
            const children = Array.from(node.children);
            for (const child of children) {
                result += extractFromNode(child);
            }
            return result;
        }

        let result = '';
        const children = Array.from(node.children);

        switch(nodeType) {
            case 'mi': // Identifier (like x, y, log)
            case 'mn': // Number
            case 'mo': // Operator
                const useElements = node.querySelectorAll('use');
                if (useElements.length > 0) {
                    result = Array.from(useElements)
                        .map(use => {
                            const dataC = use.getAttribute('data-c');
                            return dataC ? hexToChar(dataC) : '';
                        })
                        .join('');
                }
                break;

            case 'msub': // Subscript
                if (children.length >= 2) {
                    result = extractFromNode(children[0]) + '_' + extractFromNode(children[1]);
                }
                break;

            case 'msup': // Superscript
                if (children.length >= 2) {
                    result = extractFromNode(children[0]) + '^' + extractFromNode(children[1]);
                }
                break;

            case 'mfenced': // Parentheses with content
                result = '(';
                for (let i = 0; i < children.length; i++) {
                    const child = children[i];
                    const childType = child.getAttribute('data-mml-node');
                    if (childType !== 'mo' ||
                        (childType === 'mo' && !child.querySelector('use[data-c="28"]') &&
                         !child.querySelector('use[data-c="29"]'))) {
                        result += extractFromNode(child);
                    }
                }
                result += ')';
                break;

            case 'mfrac': // Fraction
                if (children.length >= 2) {
                    const numerator = extractFromNode(children[0]);
                    const denominator = extractFromNode(children[1]);
                    result = numerator + '/' + denominator;
                }
                break;

            case 'semantics': // Semantics wrapper (common in MathML)
            case 'mrow': // Row of elements
            case 'math': // Root math element
            case 'mstyle': // Style wrapper
            case 'mrow': // Row (can appear multiple times)
                for (const child of children) {
                    result += extractFromNode(child);
                }
                break;

            default:
                // For unknown node types, still try to process children
                for (const child of children) {
                    result += extractFromNode(child);
                }
                break;
        }

        return result;
    }

    // Main function to extract and optimize equations
    function extractAndOptimizeEquations() {
        // Find all <g> elements
        const allGElements = Array.from(document.querySelectorAll('g'));

        // Filter by criteria
        const gElements = allGElements.filter(g => matchesCriteria(g));

        if (gElements.length === 0) {
            // Try alternative approach: look for math nodes anywhere
            const mathNodes = Array.from(document.querySelectorAll('[data-mml-node="math"]'));
            if (mathNodes.length === 0) {
                return { equations: [], count: 0, message: "No equations found." };
            }

            // Use the parent <g> of each math node
            const parentGElements = mathNodes
                .map(math => {
                    let parent = math.parentElement;
                    while (parent && parent.tagName !== 'G') {
                        parent = parent.parentElement;
                    }
                    return parent;
                })
                .filter(g => g !== null)
                .filter((g, index, self) => self.indexOf(g) === index); // Remove duplicates

            if (parentGElements.length === 0) {
                return { equations: [], count: 0, message: "No equations found." };
            }

            // Extract from these
            const equations = mathNodes.map((mathNode, index) => {
                const rawEquation = extractFromNode(mathNode);
                if (!rawEquation) return null;
                return optimizeEquation(rawEquation);
            }).filter(eq => eq);

            return {
                equations: equations,
                count: equations.length,
                message: `Found ${equations.length} equation(s) (alternative method)`
            };
        }

        // Extract equations from matching <g> elements
        const equations = gElements.map((g, index) => {
            const mathNode = findMathNode(g);
            if (!mathNode) return null;

            const rawEquation = extractFromNode(mathNode);
            if (!rawEquation) return null;

            return optimizeEquation(rawEquation);
        }).filter(eq => eq);

        return {
            equations: equations,
            count: equations.length,
            message: `Found ${equations.length} equation(s)`
        };
    }

    // Optimize a single equation
    function optimizeEquation(rawEquation) {
        return rawEquation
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

    // Function to show a notification
    function showNotification(message, type = 'info') {
        if (typeof GM_notification !== 'undefined') {
            GM_notification({
                text: message,
                title: 'Math Equation Extractor',
                timeout: 3000
            });
        } else {
            const notification = document.createElement('div');
            notification.textContent = message;
            notification.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                background: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : '#2196F3'};
                color: white;
                padding: 15px 20px;
                border-radius: 5px;
                z-index: 999999;
                font-family: Arial, sans-serif;
                font-size: 14px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                animation: fadeInOut 3s ease-in-out;
                max-width: 300px;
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
            document.body.appendChild(notification);

            setTimeout(() => {
                if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                }
                if (document.head.contains(style)) {
                    document.head.removeChild(style);
                }
            }, 3000);
        }
    }

    // Function to copy text to clipboard
    function copyToClipboard(text) {
        if (typeof GM_setClipboard !== 'undefined') {
            GM_setClipboard(text);
            return true;
        } else {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.select();
            try {
                document.execCommand('copy');
                document.body.removeChild(textarea);
                return true;
            } catch (err) {
                document.body.removeChild(textarea);
                return false;
            }
        }
    }

    // Main hotkey handler
    function handleHotkey(event) {
        const keyPressed = event.key.toUpperCase() === HOTKEY_KEY.toUpperCase();
        const ctrlPressed = !HOTKEY_CTRL || event.ctrlKey;
        const shiftPressed = !HOTKEY_SHIFT || event.shiftKey;
        const altPressed = !HOTKEY_ALT || event.altKey;
        const metaPressed = !HOTKEY_META || event.metaKey;

        if (keyPressed && ctrlPressed && shiftPressed && altPressed && metaPressed) {
            event.preventDefault();
            event.stopPropagation();

            const result = extractAndOptimizeEquations();

            if (result.count === 0) {
                showNotification(result.message, 'info');
                return;
            }

            const equationsText = result.equations.join('\n');
            const copySuccess = copyToClipboard(equationsText);

            if (copySuccess) {
                showNotification(`✅ ${result.message} Copied to clipboard!`, 'success');
                console.log('=== Extracted Equations ===');
                console.log(equationsText);
                console.log('===========================');
            } else {
                showNotification(`❌ ${result.message} Failed to copy. Check console.`, 'error');
                console.log('=== Extracted Equations ===');
                console.log(equationsText);
                console.log('===========================');
            }
        }
    }

    // Add event listener
    document.addEventListener('keydown', handleHotkey, true);

    // Show a startup notification
    console.log(`Math Equation Extractor loaded. Matching rule: ${Object.keys(MATCHING_RULES).find(key => MATCHING_RULES[key] === CURRENT_RULE)}`);
    console.log(`Press ${HOTKEY_CTRL ? 'Ctrl+' : ''}${HOTKEY_SHIFT ? 'Shift+' : ''}${HOTKEY_ALT ? 'Alt+' : ''}${HOTKEY_META ? 'Meta+' : ''}${HOTKEY_KEY} to extract equations.`);

    setTimeout(() => {
        showNotification(`Math Equation Extractor loaded. Press ${HOTKEY_CTRL ? 'Ctrl+' : ''}${HOTKEY_SHIFT ? 'Shift+' : ''}${HOTKEY_KEY}`, 'info');
    }, 1000);

})();
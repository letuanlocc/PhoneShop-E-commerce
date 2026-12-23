import { parseDocument } from "htmlparser2";
import { findAll, getAttributeValue, textContent } from "domutils";
import type { AnyNode, Element } from "domhandler";

export function parseHtml(html: string) {
    return parseDocument(html);
}

export function findByClass(root: AnyNode | AnyNode[], className: string): Element[] {
    return findAll(
        (node): node is Element =>
            node.type === "tag" &&
            typeof (node as Element).attribs?.class === "string" &&
            ((node as Element).attribs?.class ?? "").split(/\s+/).includes(className),
        Array.isArray(root) ? root : [root],
    );
}

export function findByTag(root: AnyNode | AnyNode[], tagName: string): Element[] {
    return findAll(
        (node): node is Element =>
            node.type === "tag" && (node as Element).name === tagName,
        Array.isArray(root) ? root : [root],
    );
}

export function getText(root: AnyNode | AnyNode[]): string {
    return textContent(Array.isArray(root) ? root : [root]).trim();
}

export function getAttr(element: Element, name: string): string | undefined {
    return getAttributeValue(element, name);
}

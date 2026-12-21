# Case Fracture — Visual design rules

## Source of truth

The only external visual-design reference is the collection
[VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md).

Current reference: [IBM DESIGN.md](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/ibm/DESIGN.md), blob `dbef1c5b20357a8953e6832e5d383a866a66f11a`.
Use its flat geometry and inverse-surface palette for this original forensic game, not IBM's actual product UI, branding, or proprietary assets.

## Mandatory owner constraints

- All interface corners are square (`border-radius: 0`), without pills, capsule tabs, round labels, gratuitous card outlines, or decorative shadows.
- Ordinary actions are text-first: inactive labels use the secondary text colour; active labels use brighter, heavier text and, when needed, a thin underline or left rule. No filled backgrounds for routine navigation, evidence rows, version choices, pin/unpin, clear, removal, language changes, tags, or passive status.
- Reserve filled, square primary-action buttons for the few consequential actions, such as entering the case and submitting a deduction or final report.
- Use the inverse charcoal, white and neutral-gray palette from the selected reference, blue for significant actions and focus, and semantic colours only for actual status.
- Keep document-style structure: aligned text, visible information hierarchy, thin dividers, readable data tables. Avoid gratuitous boxes, gradients and visual ornaments.
- Keep semantic links and buttons for assistive technology even when they look like plain text. Preserve clear keyboard focus, contrast, responsive layouts, generous touch targets and reduced-motion preferences.
- Keep the game recognisably original; do not copy a real company's logo, interface layout, or brand identity. Do not invent a new visual system or switch references without the owner's approval.
- Font families follow the design reference where installed; keep local CJK and system fallbacks. Do not add external font services or unlicensed fonts without approval.

Apply these rules to every subsequent UI task, including the future menu, archive reader and deduction workbench. This file takes precedence over optional rounded treatments in the reference.

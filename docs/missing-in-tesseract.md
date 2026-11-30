# Local compositions

Tesseract 1.1.0 supplies buttons, inputs, checkboxes, dropdowns, tabs, sidebar, header and tables. ZyDoc composes those into a file intake drop zone (native file input), cited source-image viewer (image and fractional overlay), review row/editor, status label and token gallery. No alternate UI kit is used. Lucide supplies local SVG icon nodes to Tesseract slots, avoiding reliance on remote icons for primary navigation.

The published declaration files omit most component props. `src/components/ui.tsx` is a compatibility facade over the real package; it adds no substitute implementations. The compatibility cast is isolated there; domain contracts and state remain strictly typed. A future library release should supply complete component prop declarations.

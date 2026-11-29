import { cx } from "./ui";

/** "AHC" set in three square blocks: the Tech Hub's wordmark (styles: .th-blocks in index.css). */
export function AhcBlocks({ className = "", inverse = false }) {
  return (
    <span role="img" aria-label="AHC" className={cx("th-blocks", inverse && "th-blocks--inverse", className)}>
      {["A", "H", "C"].map((l) => <span key={l} aria-hidden="true">{l}</span>)}
    </span>
  );
}

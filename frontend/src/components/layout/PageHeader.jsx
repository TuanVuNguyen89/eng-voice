/**
 * A screen title in the design's two-line style: `title` in slate, `accent` in blue below it,
 * with optional actions on the right (below on phones).
 */
export default function PageHeader({ title, accent, children }) {
  return (
    <div className="page-head">
      <h1 className="h1">
        {title}
        {accent && <em>{accent}</em>}
      </h1>
      {children && <div className="page-head-end">{children}</div>}
    </div>
  );
}

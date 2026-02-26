interface TagSidebarProps {
  tags: Map<string, string>;
  activeTags: Set<string>;
  getColor: (tag: string) => string;
  onToggleTag: (tag: string) => void;
}

export function TagSidebar({ tags, activeTags, getColor, onToggleTag }: TagSidebarProps) {
  if (tags.size === 0) {
    return (
      <div className="tag-sidebar">
        <div className="tag-sidebar-header">Tags</div>
        <div className="tag-sidebar-empty">
          No tags detected yet. Use <code>[TAG]</code> prefix in console logs.
        </div>
      </div>
    );
  }

  const sortedTags = Array.from(tags.keys()).sort();

  return (
    <div className="tag-sidebar">
      <div className="tag-sidebar-header">Tags</div>
      <div className="tag-sidebar-list">
        {sortedTags.map((tag) => {
          const color = getColor(tag);
          const isActive = activeTags.size === 0 || activeTags.has(tag);
          return (
            <label key={tag} className={`tag-sidebar-item ${isActive ? 'active' : 'dimmed'}`}>
              <input
                type="checkbox"
                checked={activeTags.has(tag)}
                onChange={() => onToggleTag(tag)}
              />
              <span className="tag-swatch" style={{ backgroundColor: color }} />
              <span className="tag-label">{tag}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

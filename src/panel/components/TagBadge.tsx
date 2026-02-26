interface TagBadgeProps {
  tag: string;
  color: string;
}

export function TagBadge({ tag, color }: TagBadgeProps) {
  return (
    <span
      className="tag-badge"
      style={{
        backgroundColor: color + '22',
        color,
        borderColor: color + '44',
      }}
    >
      {tag}
    </span>
  );
}

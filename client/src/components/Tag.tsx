interface TagProps {
  children: React.ReactNode;
  variant?: 'pass' | 'fail' | 'inconclusive' | 'default';
}

export default function Tag({ children, variant = 'default' }: TagProps) {
  const variantClasses = {
    pass: 'bg-green-100 text-green-800',
    fail: 'bg-red-100 text-red-800',
    inconclusive: 'bg-yellow-100 text-yellow-800',
    default: 'bg-gray-100 text-gray-800',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${variantClasses[variant]}`}
    >
      {children}
    </span>
  );
}


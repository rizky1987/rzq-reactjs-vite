const SkeletonChart = () => (
  <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 animate-pulse h-80">
    <div className="h-4 bg-gray-200 rounded w-1/3 mb-6" />
    <div className="flex items-end gap-3 h-52 px-2">
      {[60, 80, 45, 90, 70, 55].map((h, i) => (
        <div key={i} className="flex-1 bg-gray-200 rounded-t" style={{ height: `${h}%` }} />
      ))}
    </div>
  </div>
);

export default SkeletonChart;

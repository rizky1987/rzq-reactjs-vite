const SkeletonCard = () => (
  <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-gray-100 animate-pulse">
    <div className="h-3 bg-gray-200 rounded w-1/2 mb-4" />
    <div className="h-8 bg-gray-200 rounded w-3/4 mb-3" />
    <div className="h-3 bg-gray-200 rounded w-1/3" />
  </div>
);

export default SkeletonCard;

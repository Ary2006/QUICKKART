import React, { useState, useRef, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { visualSearch } from "../../redux/slice/productsSlice";
import { Link } from "react-router-dom";
import { IoMdClose } from "react-icons/io";
import { LuCamera, LuScanSearch, LuTag, LuX } from "react-icons/lu";

const VisualSearchModal = ({ isOpen, onClose }) => {
  const dispatch = useDispatch();
  const { visualSearchResults, visualSearchLoading, visualSearchError } =
    useSelector((state) => state.products);

  const [preview, setPreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const handleFile = useCallback((file) => {
    if (!file || !file.type.startsWith("image/")) return;
    setPreview(URL.createObjectURL(file));
    dispatch(visualSearch(file));
  }, [dispatch]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    handleFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleReset = () => {
    setPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const { filters, products } = visualSearchResults;

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
        onClick={handleClose}
        aria-label="Close visual search"
      />

      {/* Modal panel */}
      <div
        className="fixed inset-x-0 bottom-0 md:inset-0 md:flex md:items-center md:justify-center z-[101]"
        role="dialog"
        aria-modal="true"
        aria-label="AI Visual Search"
      >
        <div
          className="bg-white w-full md:w-[90vw] md:max-w-5xl md:rounded-2xl shadow-2xl 
                     flex flex-col max-h-[95dvh] md:max-h-[90vh] overflow-hidden
                     rounded-t-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
            <div className="flex items-center gap-2">
              <LuScanSearch className="h-5 w-5 text-[#ea2e0e]" />
              <h2 className="text-lg font-semibold text-gray-900">AI Visual Search</h2>
            </div>
            <button
              onClick={handleClose}
              id="visual-search-close"
              className="p-1.5 rounded-full hover:bg-gray-100 transition-colors"
            >
              <IoMdClose className="h-5 w-5 text-gray-600" />
            </button>
          </div>

          {/* Scrollable body */}
          <div className="overflow-y-auto">
            {/* Upload area */}
            <div className="px-6 py-5">
              {!preview ? (
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative border-2 border-dashed rounded-2xl cursor-pointer
                             flex flex-col items-center justify-center gap-3 p-10
                             transition-all duration-200
                             ${isDragging
                               ? "border-[#ea2e0e] bg-[#ea2e0e]/5 scale-[1.01]"
                               : "border-gray-200 hover:border-[#ea2e0e]/50 hover:bg-gray-50"
                             }`}
                >
                  <div className={`p-4 rounded-full transition-colors ${isDragging ? "bg-[#ea2e0e]/10" : "bg-gray-100"}`}>
                    <LuCamera className={`h-8 w-8 transition-colors ${isDragging ? "text-[#ea2e0e]" : "text-gray-400"}`} />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-gray-700">
                      Drop your product image here
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      or <span className="text-[#ea2e0e] font-medium">click to browse</span> · PNG, JPG, WEBP
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                    id="visual-search-input"
                  />
                </div>
              ) : (
                <div className="flex gap-4 items-start bg-gray-50 rounded-2xl p-4">
                  {/* Preview */}
                  <div className="relative shrink-0">
                    <img
                      src={preview}
                      alt="Uploaded product"
                      className="w-24 h-24 md:w-32 md:h-32 object-cover rounded-xl shadow-sm"
                    />
                    <button
                      onClick={handleReset}
                      className="absolute -top-2 -right-2 bg-white border border-gray-200 rounded-full p-0.5 shadow-sm hover:bg-red-50 transition-colors"
                    >
                      <LuX className="h-3.5 w-3.5 text-gray-600" />
                    </button>
                  </div>

                  {/* Status */}
                  <div className="flex-1 min-w-0">
                    {visualSearchLoading && (
                      <div className="flex flex-col gap-2 pt-2">
                        <div className="flex items-center gap-2">
                          <span className="relative flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ea2e0e] opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-[#ea2e0e]"></span>
                          </span>
                          <span className="text-sm font-medium text-gray-700">Analyzing image with Claude AI…</span>
                        </div>
                        <p className="text-xs text-gray-400">Detecting category, color, style & more</p>
                        {/* skeleton pills */}
                        <div className="flex gap-2 mt-1 flex-wrap">
                          {[70, 50, 80, 60].map((w, i) => (
                            <div key={i} className={`h-6 rounded-full bg-gray-200 animate-pulse`} style={{ width: w }} />
                          ))}
                        </div>
                      </div>
                    )}

                    {!visualSearchLoading && filters && (
                      <div className="flex flex-col gap-2 pt-1">
                        {Object.keys(filters).length > 0 && (
                          <>
                            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider flex items-center gap-1">
                              <LuTag className="h-3.5 w-3.5" /> Detected attributes
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {Object.entries(filters)
                                .filter(([, v]) => v)
                                .map(([key, value]) => (
                                  <span
                                    key={key}
                                    className="inline-flex items-center gap-1 text-xs bg-white border border-gray-200 
                                               text-gray-700 rounded-full px-3 py-1 shadow-xs font-medium capitalize"
                                  >
                                    <span className="text-gray-400 text-[10px] uppercase">{key}</span>
                                    {value}
                                  </span>
                                ))}
                            </div>
                          </>
                        )}
                        <p className="text-xs text-gray-400 mt-1">
                          Showing {products?.length || 0} similar products
                        </p>
                      </div>
                    )}

                    {!visualSearchLoading && visualSearchError && (
                      <div className="pt-2">
                        <p className="text-sm text-red-500 font-medium">⚠️ Visual Search Unavailable</p>
                        <p className="text-xs text-gray-500 mt-1">{visualSearchError}</p>
                        <Link
                          to="/collections/all"
                          onClick={handleClose}
                          className="mt-2 inline-block text-xs text-[#ea2e0e] hover:underline font-medium"
                        >
                          Browse collections instead →
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Results Grid */}
            {!visualSearchLoading && products?.length > 0 && (
              <div className="px-6 pb-6">
                <h3 className="text-sm font-semibold text-gray-700 mb-4">
                  Similar Products Found
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {products.map((product) => (
                    <Link
                      key={product._id}
                      to={`/product/${product._id}`}
                      onClick={handleClose}
                      className="group block rounded-xl overflow-hidden bg-gray-50 hover:shadow-md transition-all duration-200 hover:-translate-y-0.5"
                    >
                      <div className="aspect-[3/4] overflow-hidden bg-gray-100">
                        {product.images?.[0]?.url ? (
                          <img
                            src={product.images[0].url}
                            alt={product.images[0].altText || product.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-300">
                            <LuCamera className="h-8 w-8" />
                          </div>
                        )}
                      </div>
                      <div className="p-2.5">
                        {product.brand && (
                          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-0.5">
                            {product.brand}
                          </p>
                        )}
                        <p className="text-xs font-medium text-gray-800 leading-tight line-clamp-2 mb-1">
                          {product.name}
                        </p>
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-sm font-bold text-gray-900">
                            ₹{product.discountPrice || product.price}
                          </span>
                          {product.discountPrice && product.discountPrice < product.price && (
                            <span className="text-[10px] text-gray-400 line-through">
                              ₹{product.price}
                            </span>
                          )}
                        </div>
                        {product.colors?.length > 0 && (
                          <div className="flex gap-1 mt-1.5">
                            {product.colors.slice(0, 4).map((c, i) => (
                              <span
                                key={i}
                                className="text-[9px] bg-gray-200 text-gray-600 rounded px-1 py-0.5 capitalize"
                              >
                                {c}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Empty state after search */}
            {!visualSearchLoading && filters && products?.length === 0 && !visualSearchError && (
              <div className="px-6 pb-8 flex flex-col items-center gap-3 text-center">
                <div className="p-4 bg-gray-100 rounded-full">
                  <LuScanSearch className="h-8 w-8 text-gray-300" />
                </div>
                <p className="text-sm font-medium text-gray-600">No matching products found</p>
                <p className="text-xs text-gray-400">
                  Try uploading a different image or browsing our collections.
                </p>
                <Link
                  to="/collections/all"
                  onClick={handleClose}
                  className="text-xs text-[#ea2e0e] font-medium hover:underline"
                >
                  Browse all products →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default VisualSearchModal;

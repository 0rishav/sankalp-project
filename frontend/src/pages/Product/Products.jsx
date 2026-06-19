import React, { useState, useEffect } from "react";
import axiosInstance from "../../utils/axiosInstance";
import { useDispatch } from "react-redux";
import { addToCartAsync } from "../../redux/cartAction";

const Products = () => {
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  const dispatch = useDispatch();

  const fetchCategories = async () => {
    try {
      const { data } = await axiosInstance.get("/category/all-category");
      setCategories([{ _id: "All", name: "सभी" }, ...data.categories]);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        search: searchTerm,
      };
      if (selectedCategory !== "All") params.category = selectedCategory;
      const { data } = await axiosInstance.get("/product/all-product", {
        params,
      });
      setProducts(data.products);
      setTotalPages(data.totalPages);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [selectedCategory, searchTerm, page]);

  const handleAddToCart = (product) => {
    dispatch(addToCartAsync(product));
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12">
      <div className="container mx-auto px-4 sm:px-4 md:px-6 lg:px-20">
        {/* Page Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-serif font-bold text-stone-900 mb-2 tracking-wide">
            हमारे उत्पाद
          </h1>
          <p className="text-stone-500 text-sm tracking-wide">
            विभिन्न श्रेणियों में उपलब्ध शुद्ध एवं गुणवत्तापूर्ण पूजन सामग्री
          </p>
        </div>

        {/* Search Bar */}
        <div className="flex justify-center mb-8">
          <div className="relative w-full max-w-md">
            <input
              type="text"
              placeholder="उत्पाद खोजें..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              className="w-full px-4 py-2.5 pl-10 pr-4 text-stone-700 bg-white border border-stone-300 rounded-full focus:outline-none focus:ring-2 focus:ring-amber-700 focus:border-transparent shadow-sm"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg
                className="h-5 w-5 text-stone-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Category Filters */}
        <div className="mb-10 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 max-w-5xl mx-auto">
          {categories.map((cat) => (
            <button
              key={cat._id}
              onClick={() => {
                setSelectedCategory(cat._id);
                setPage(1);
              }}
              className={`px-4 py-3 rounded-xl text-sm font-medium text-center leading-snug transition-all duration-200 ${
                selectedCategory === cat._id
                  ? "bg-amber-800 text-white shadow-sm"
                  : "bg-white text-stone-700 border border-stone-300 hover:bg-amber-50 hover:border-amber-700"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Products Grid */}
        {loading ? (
          <div className="flex flex-col justify-center items-center py-32 space-y-4">
            <div className="relative w-12 h-12">
              <div className="absolute inset-0 rounded-full border-2 border-stone-200/60" />
              <div className="absolute inset-0 rounded-full border-2 border-t-amber-800 animate-spin" />
            </div>
            <span className="text-[10px] font-bold tracking-[0.2em] text-stone-400 uppercase">
              विवरण लोड हो रहा है...
            </span>
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
            {products.map((product) => {
              const hasDiscount =
                product.discountPrice && product.discountPrice > 0;
              const displayPrice = hasDiscount
                ? product.discountPrice
                : product.price;

              return (
                <div
                  key={product._id}
                  className="group bg-[#FAF9F5] border border-stone-200/50 rounded-[2rem] overflow-hidden hover:bg-white hover:shadow-[0_30px_60px_rgba(44,42,38,0.04)] hover:border-stone-300/80 transition-all duration-500 flex flex-col relative"
                >
                  {/* IMAGE */}
                  <div className="w-full h-64 bg-[#FCFBF7] overflow-hidden relative border-b border-stone-100">
                    <img
                      src={
                        product.images?.[0]?.secure_url ||
                        "/img/placeholder.jpg"
                      }
                      alt={product.name?.hindi}
                      className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:scale-105"
                      loading="lazy"
                    />
                    {hasDiscount && (
                      <span className="absolute top-4 left-4 bg-amber-800 text-[#FCFBF7] text-[9px] font-black tracking-widest uppercase py-1 px-2.5 rounded-md shadow-sm">
                        विशेष लाभ
                      </span>
                    )}
                  </div>

                  {/* CONTENT */}
                  <div className="p-6 flex flex-col flex-grow text-left space-y-3">
                    <div className="space-y-1 flex-grow">
                      <h3 className="text-base font-serif font-bold text-stone-900 tracking-wide line-clamp-1 group-hover:text-amber-800 transition-colors duration-300">
                        {product.name?.hindi}
                      </h3>
                      <p className="text-[13px] text-stone-400 font-medium leading-relaxed tracking-wide line-clamp-2">
                        {product.description?.hindi ||
                          "इस उत्पाद का विवरण उपलब्ध नहीं है।"}
                      </p>
                    </div>

                    {/* PRICE + ADD TO CART */}
                    <div className="pt-4 border-t border-stone-200/40 flex items-center justify-between gap-2">
                      <div className="flex flex-col">
                        {hasDiscount && (
                          <span className="text-[11px] font-bold text-stone-400 line-through tracking-wider">
                            ₹{product.price.toFixed(2)}
                          </span>
                        )}
                        <span className="text-lg font-serif font-black text-stone-900">
                          ₹{displayPrice.toFixed(2)}
                        </span>
                      </div>

                      <button
                        onClick={() => handleAddToCart(product)}
                        className="inline-flex items-center justify-center bg-stone-900 hover:bg-amber-800 text-[#FCFBF7] text-[10px] font-bold tracking-widest uppercase py-3 px-5 rounded-xl transition-colors duration-300 cursor-pointer shadow-sm hover:shadow-md gap-1.5 shrink-0"
                      >
                        <span>जोड़ें</span>
                        <svg
                          className="w-3.5 h-3.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2.5}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 4.5v15m7.5-7.5h-15"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-32 border border-dashed border-stone-200 rounded-[2.5rem] bg-[#FAF9F5]">
            <svg
              className="w-8 h-8 text-stone-300 mx-auto mb-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m16.5 0a2.25 2.25 0 00-2.25-2.25H6.622a2.25 2.25 0 00-2.25 2.25m16.5 0V6.75A2.25 2.25 0 0018 4.5H6a2.25 2.25 0 00-2.25 2.25V7.5m16.5 0H3.75"
              />
            </svg>
            <h3 className="text-sm font-serif font-bold text-stone-800 uppercase tracking-widest mb-1">
              कोई उत्पाद नहीं मिला
            </h3>
            <p className="text-xs text-stone-400 font-medium tracking-wide">
              आपकी खोज से मेल खाता कोई उत्पाद नहीं मिला। कृपया फ़िल्टर बदल कर पुनः प्रयास करें।
            </p>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center mt-10 gap-2 flex-wrap">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`w-10 h-10 rounded-lg border font-medium transition-colors duration-200 ${
                  page === p
                    ? "bg-amber-800 text-white border-amber-800"
                    : "bg-white text-stone-700 border-stone-300 hover:bg-amber-50"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        )}

        {/* Trust / Promise Section */}
        <div className="mt-20 bg-[#FAF9F5] border border-stone-200/60 rounded-[2.5rem] p-10 sm:p-12 shadow-[0_30px_70px_rgba(44,42,38,0.01)] text-left relative overflow-hidden transition-all duration-300">
          <div className="space-y-2 mb-12 border-b border-stone-200/60 pb-6">
            <span className="text-[10px] font-bold tracking-[0.25em] text-amber-700 uppercase block">
              हमारा वादा
            </span>
            <h2 className="text-3xl font-serif font-bold text-stone-900 tracking-wide">
              हमारे उत्पाद ही क्यों चुनें?
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="group bg-[#FCFBF7] border border-stone-200/40 rounded-2xl p-6 hover:bg-white hover:shadow-[0_20px_50px_rgba(44,42,38,0.03)] hover:border-stone-300/80 transition-all duration-500 flex flex-col space-y-4">
              <div className="w-12 h-12 bg-amber-100/40 border border-amber-200/50 rounded-xl flex items-center justify-center text-amber-800 group-hover:bg-stone-900 group-hover:text-[#FCFBF7] transition-all duration-500 shadow-sm">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z"
                  />
                </svg>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-serif font-bold text-stone-900 tracking-wide">
                  शुद्धता की गारंटी
                </h3>
                <p className="text-[13px] text-stone-400 font-medium leading-relaxed tracking-wide">
                  सभी सामग्री को सावधानीपूर्वक चुना जाता है, ताकि आपको शुद्ध, उत्तम गुणवत्ता वाली पूजन सामग्री ही मिले।
                </p>
              </div>
            </div>

            <div className="group bg-[#FCFBF7] border border-stone-200/40 rounded-2xl p-6 hover:bg-white hover:shadow-[0_20px_50px_rgba(44,42,38,0.03)] hover:border-stone-300/80 transition-all duration-500 flex flex-col space-y-4">
              <div className="w-12 h-12 bg-amber-100/40 border border-amber-200/50 rounded-xl flex items-center justify-center text-amber-800 group-hover:bg-stone-900 group-hover:text-[#FCFBF7] transition-all duration-500 shadow-sm">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8.25 18.75a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM19.5 18.75a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3.5 5.75h14.286c.613 0 1.148.417 1.305 1.013l1.91 7.24a.75.75 0 01-.724.941H3.5M3.5 5.75L2.3 3.1a.75.75 0 00-.685-.45H.75M3.5 5.75v10.5M3.5 16.25h14"
                  />
                </svg>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-serif font-bold text-stone-900 tracking-wide">
                  त्वरित डिलीवरी
                </h3>
                <p className="text-[13px] text-stone-400 font-medium leading-relaxed tracking-wide">
                  सुरक्षित एवं भरोसेमंद नेटवर्क के माध्यम से आपका ऑर्डर सही समय पर आपके घर तक पहुँचाया जाता है।
                </p>
              </div>
            </div>

            <div className="group bg-[#FCFBF7] border border-stone-200/40 rounded-2xl p-6 hover:bg-white hover:shadow-[0_20px_50px_rgba(44,42,38,0.03)] hover:border-stone-300/80 transition-all duration-500 flex flex-col space-y-4">
              <div className="w-12 h-12 bg-amber-100/40 border border-amber-200/50 rounded-xl flex items-center justify-center text-amber-800 group-hover:bg-stone-900 group-hover:text-[#FCFBF7] transition-all duration-500 shadow-sm">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                  />
                </svg>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-serif font-bold text-stone-900 tracking-wide">
                  सहयोगपूर्ण सेवा
                </h3>
                <p className="text-[13px] text-stone-400 font-medium leading-relaxed tracking-wide">
                  आपकी हर समस्या के समाधान के लिए हमारी सहायता टीम सदैव उपलब्ध है।
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Products;
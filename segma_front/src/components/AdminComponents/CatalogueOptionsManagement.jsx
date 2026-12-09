import { useEffect, useState } from "react";
import { getCategories } from "../../services/CategorieApi";
import { getCaseMaterials } from "../../services/CaseMaterialsApi";
import { getBrands } from "../../services/BrandApi";
import {
  createAdminCategory,
  createAdminCaseMaterial,
  deleteAdminCategory,
  deleteAdminCaseMaterial,
  createAdminBrand,
  deleteAdminBrand,
  updateAdminCategoryBrand,
} from "../../services/adminApi";

const getErrorMessage = (error) =>
  error.response?.data?.message ||
  error.response?.data?.error ||
  Object.values(error.response?.data?.errors ?? {}).flat()[0] ||
  error.message ||
  "Something went wrong.";

const Panel = ({ title, count, loading, children }) => (
  <article className="min-w-0 space-y-5 bg-white p-5 ring-1 ring-black/5 sm:p-6">
    <div className="flex items-baseline justify-between gap-3">
      <h3 className="text-sm font-medium uppercase tracking-[0.15em] text-neutral-900">{title}</h3>
      {!loading && <span className="text-xs tabular-nums text-neutral-400">{count}</span>}
    </div>
    {children}
  </article>
);

const Loading = () => <p className="py-6 text-center text-sm text-neutral-400">Loading…</p>;

function CatalogueOptionsManagement() {
  const [categories, setCategories] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [categoryName, setCategoryName] = useState("");
  const [categoryBrandId, setCategoryBrandId] = useState("");
  const [brands, setBrands] = useState([]);
  const [brandName, setBrandName] = useState("");
  const [materialName, setMaterialName] = useState("");
  const [materialDescription, setMaterialDescription] = useState("");
  const [materialImage, setMaterialImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const reload = async () => {
    const [categoryResponse, materialResponse, brandResponse] = await Promise.all([
      getCategories(),
      getCaseMaterials(),
      getBrands(),
    ]);
    setCategories(categoryResponse.data?.data ?? categoryResponse.data);
    setMaterials(materialResponse.data?.data ?? materialResponse.data);
    setBrands(brandResponse.data ?? []);
  };

  useEffect(() => {
    let active = true;
    Promise.all([getCategories(), getCaseMaterials(), getBrands()])
      .then(([categoryResponse, materialResponse, brandResponse]) => {
        if (!active) return;
        const categoryList = categoryResponse.data?.data ?? categoryResponse.data;
        const materialList = materialResponse.data?.data ?? materialResponse.data;
        if (!Array.isArray(categoryList) || !Array.isArray(materialList)) {
          throw new Error("Catalogue options response was invalid.");
        }
        setCategories(categoryList);
        setMaterials(materialList);
        setBrands(Array.isArray(brandResponse.data) ? brandResponse.data : []);
      })
      .catch((error) => {
        if (active) setErrorMessage(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreateCategory = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      await createAdminCategory(categoryName.trim(), categoryBrandId ? Number(categoryBrandId) : null);
      await reload();
      setCategoryName("");
      setSuccessMessage("Collection added.");
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleCreateBrand = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      await createAdminBrand(brandName.trim());
      await reload();
      setBrandName("");
      setSuccessMessage("Brand added.");
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBrand = async (brand) => {
    if (!window.confirm(`Delete brand "${brand.name}"? Its collections are kept. Brands used by watches cannot be deleted.`)) {
      return;
    }
    setErrorMessage("");
    setSuccessMessage("");
    try {
      await deleteAdminBrand(brand.id);
      await reload();
      setSuccessMessage("Brand deleted.");
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  };

  // Link a collection to a brand; its watches take that brand
  const handleCollectionBrand = async (category, brandId) => {
    setErrorMessage("");
    setSuccessMessage("");
    try {
      await updateAdminCategoryBrand(category.id, brandId ? Number(brandId) : null);
      await reload();
      setSuccessMessage(`"${category.name}" updated.`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  };

  const handleCreateMaterial = async (event) => {
    event.preventDefault();
    if (!materialImage) {
      setErrorMessage("Choose an image for the case material.");
      return;
    }

    const formData = new FormData();
    formData.append("material", materialName.trim());
    formData.append("description", materialDescription.trim());
    formData.append("path", materialImage);
    const form = event.currentTarget;
    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      await createAdminCaseMaterial(formData);
      await reload();
      setMaterialName("");
      setMaterialDescription("");
      setMaterialImage(null);
      form.reset();
      setSuccessMessage("Case material added.");
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (kind, item) => {
    const label = kind === "category" ? item.name : item.material;
    if (!window.confirm(`Delete "${label}"? Options assigned to watches cannot be deleted.`)) {
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");
    try {
      if (kind === "category") {
        await deleteAdminCategory(item.id);
        setCategories((current) => current.filter((entry) => entry.id !== item.id));
      } else {
        await deleteAdminCaseMaterial(item.id);
        setMaterials((current) => current.filter((entry) => entry.id !== item.id));
      }
      setSuccessMessage(`${kind === "category" ? "Category" : "Case material"} deleted.`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  };

  const field =
    "h-11 w-full min-w-0 border border-neutral-200 bg-white px-3 text-sm text-neutral-800 outline-none transition-colors focus:border-neutral-900";
  const addButton =
    "h-11 shrink-0 bg-neutral-900 px-5 text-xs uppercase tracking-[0.15em] text-white transition-colors hover:bg-black disabled:opacity-50";
  const deleteButton =
    "shrink-0 text-[11px] uppercase tracking-[0.12em] text-neutral-400 transition-colors hover:text-[#C40D2E]";


  return (
    <section className="space-y-6">
      <div>
        <p className="text-[10px] uppercase tracking-[0.3em] text-[#C40D2E]">Admin</p>
        <h2 className="mt-1 text-3xl font-light tracking-wide text-neutral-900">Catalogue options</h2>
        <p className="mt-1 max-w-2xl text-sm text-neutral-500">
          Manage brands, their collections (e.g. Omega → Seamaster) and watch case materials. Options already used by watches are protected from deletion.
        </p>
      </div>
      {errorMessage && (
        <p role="alert" className="border-l-2 border-[#C40D2E] bg-white px-4 py-3 text-sm text-[#C40D2E] ring-1 ring-black/5">
          {errorMessage}
        </p>
      )}
      {successMessage && (
        <p role="status" className="border-l-2 border-emerald-600 bg-white px-4 py-3 text-sm text-emerald-700 ring-1 ring-black/5">
          {successMessage}
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title="Brands" count={brands.length} loading={loading}>
          <form onSubmit={handleCreateBrand} className="flex gap-2">
            <input
              value={brandName}
              onChange={(event) => setBrandName(event.target.value)}
              placeholder="Brand name (e.g. Rolex)"
              maxLength={100}
              required
              className={`${field} flex-1`}
            />
            <button disabled={saving} className={addButton}>Add</button>
          </form>
          {loading ? <Loading /> : (
            <ul className="divide-y divide-neutral-100">
              {brands.map((brand) => (
                <li key={brand.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-neutral-900">{brand.name}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-neutral-500">
                      {brand.collections?.length
                        ? brand.collections.map((c) => c.name).join(", ")
                        : "No collections yet"}
                    </p>
                  </div>
                  <button type="button" onClick={() => handleDeleteBrand(brand)} className={deleteButton}>
                    Delete
                  </button>
                </li>
              ))}
              {brands.length === 0 && <li className="py-3 text-sm text-neutral-400">No brands yet.</li>}
            </ul>
          )}
        </Panel>

        <Panel title="Collections" count={categories.length} loading={loading}>
          <form onSubmit={handleCreateCategory} className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
            <input
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
              placeholder="Collection name (e.g. Seamaster)"
              maxLength={255}
              required
              className={field}
            />
            <div className="flex gap-2">
              <select
                value={categoryBrandId}
                onChange={(event) => setCategoryBrandId(event.target.value)}
                aria-label="Brand of the new collection"
                className={`${field} flex-1 sm:w-40`}
              >
                <option value="">No brand</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>{brand.name}</option>
                ))}
              </select>
              <button disabled={saving} className={`${addButton} sm:hidden`}>Add</button>
            </div>
            <button disabled={saving} className={`${addButton} hidden sm:block`}>Add</button>
          </form>
          {loading ? <Loading /> : (
            <ul className="divide-y divide-neutral-100">
              {categories.map((category) => (
                <li key={category.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                  <span className="min-w-0 flex-1 basis-full text-sm text-neutral-900 sm:basis-0 sm:truncate">{category.name}</span>
                  <select
                    value={category.brand_id ?? ""}
                    onChange={(event) => handleCollectionBrand(category, event.target.value)}
                    aria-label={`Brand of ${category.name}`}
                    className="h-9 min-w-0 flex-1 border border-neutral-200 bg-white px-2 text-sm text-neutral-700 outline-none focus:border-neutral-900 sm:w-40 sm:flex-none"
                  >
                    <option value="">No brand</option>
                    {brands.map((brand) => (
                      <option key={brand.id} value={brand.id}>{brand.name}</option>
                    ))}
                  </select>
                  <button type="button" onClick={() => handleDelete("category", category)} className={deleteButton}>
                    Delete
                  </button>
                </li>
              ))}
              {categories.length === 0 && <li className="py-3 text-sm text-neutral-400">No collections yet.</li>}
            </ul>
          )}
        </Panel>

        <Panel title="Case materials" count={materials.length} loading={loading}>
          <form onSubmit={handleCreateMaterial} className="space-y-2">
            <input
              value={materialName}
              onChange={(event) => setMaterialName(event.target.value)}
              placeholder="Material name"
              maxLength={255}
              required
              className={field}
            />
            <textarea
              value={materialDescription}
              onChange={(event) => setMaterialDescription(event.target.value)}
              placeholder="Description"
              maxLength={5000}
              required
              rows={3}
              className={`${field} h-auto py-2.5`}
            />
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(event) => setMaterialImage(event.target.files?.[0] ?? null)}
                required
                className="min-w-0 flex-1 border border-dashed border-neutral-300 bg-[#fafafa] px-3 py-2.5 text-xs text-neutral-600 file:mr-3 file:border-0 file:bg-neutral-200 file:px-3 file:py-1.5 file:text-xs file:text-neutral-800"
              />
              <button disabled={saving} className={addButton}>Add material</button>
            </div>
          </form>
          {loading ? <Loading /> : (
            <ul className="divide-y divide-neutral-100">
              {materials.map((material) => (
                <li key={material.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {material.image_path && (
                      <img src={material.image_path} alt="" className="h-12 w-12 shrink-0 bg-[#f5f5f5] object-cover" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-neutral-900">{material.material}</p>
                      <p className="line-clamp-2 text-xs leading-relaxed text-neutral-500">{material.description}</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => handleDelete("material", material)} className={deleteButton}>
                    Delete
                  </button>
                </li>
              ))}
              {materials.length === 0 && <li className="py-3 text-sm text-neutral-400">No case materials yet.</li>}
            </ul>
          )}
        </Panel>
      </div>
    </section>
  );
}

export default CatalogueOptionsManagement;

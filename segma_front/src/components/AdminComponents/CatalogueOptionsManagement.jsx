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

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Catalogue options</h2>
        <p className="mt-1 text-sm text-gray-500">
          Manage brands, their collections (e.g. Omega → Seamaster) and watch case materials. Options already used by watches are protected from deletion.
        </p>
      </div>
      {errorMessage && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {errorMessage}
        </p>
      )}
      {successMessage && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {successMessage}
        </p>
      )}
      <div className="grid gap-6 xl:grid-cols-2">
        <article className="space-y-5 rounded-xl bg-white p-6 shadow">
          <h3 className="text-lg font-semibold text-gray-800">Brands</h3>
          <form onSubmit={handleCreateBrand} className="flex gap-2">
            <input
              value={brandName}
              onChange={(event) => setBrandName(event.target.value)}
              placeholder="Brand name (e.g. Rolex)"
              maxLength={100}
              required
              className="min-w-0 flex-1 rounded border border-gray-300 p-3"
            />
            <button disabled={saving} className="rounded bg-[#C40D2E] px-4 font-semibold text-white disabled:opacity-50">
              Add
            </button>
          </form>
          {loading ? <p className="text-gray-500">Loading...</p> : (
            <ul className="divide-y">
              {brands.map((brand) => (
                <li key={brand.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-medium">{brand.name}</p>
                    <p className="truncate text-sm text-gray-500">
                      {brand.collections?.length
                        ? brand.collections.map((c) => c.name).join(", ")
                        : "No collections yet"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteBrand(brand)}
                    className="shrink-0 text-sm font-medium text-red-700 hover:underline"
                  >
                    Delete
                  </button>
                </li>
              ))}
              {brands.length === 0 && <li className="py-3 text-sm text-gray-500">No brands yet.</li>}
            </ul>
          )}
        </article>

        <article className="space-y-5 rounded-xl bg-white p-6 shadow">
          <h3 className="text-lg font-semibold text-gray-800">Collections</h3>
          <form onSubmit={handleCreateCategory} className="flex flex-wrap gap-2">
            <input
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
              placeholder="Collection name (e.g. Seamaster)"
              maxLength={255}
              required
              className="min-w-0 flex-1 rounded border border-gray-300 p-3"
            />
            <select
              value={categoryBrandId}
              onChange={(event) => setCategoryBrandId(event.target.value)}
              aria-label="Brand of the new collection"
              className="rounded border border-gray-300 p-3">
              <option value="">No brand</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>{brand.name}</option>
              ))}
            </select>
            <button disabled={saving} className="rounded bg-[#C40D2E] px-4 font-semibold text-white disabled:opacity-50">
              Add
            </button>
          </form>
          {loading ? <p className="text-gray-500">Loading...</p> : (
            <ul className="divide-y">
              {categories.map((category) => (
                <li key={category.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="min-w-0 flex-1 truncate">{category.name}</span>
                  <select
                    value={category.brand_id ?? ""}
                    onChange={(event) => handleCollectionBrand(category, event.target.value)}
                    aria-label={`Brand of ${category.name}`}
                    className="rounded border border-gray-300 px-2 py-1 text-sm">
                    <option value="">No brand</option>
                    {brands.map((brand) => (
                      <option key={brand.id} value={brand.id}>{brand.name}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleDelete("category", category)}
                    className="shrink-0 text-sm font-medium text-red-700 hover:underline"
                  >
                    Delete
                  </button>
                </li>
              ))}
              {categories.length === 0 && <li className="py-3 text-sm text-gray-500">No collections yet.</li>}
            </ul>
          )}
        </article>

        <article className="space-y-5 rounded-xl bg-white p-6 shadow">
          <h3 className="text-lg font-semibold text-gray-800">Case materials</h3>
          <form onSubmit={handleCreateMaterial} className="space-y-3">
            <input
              value={materialName}
              onChange={(event) => setMaterialName(event.target.value)}
              placeholder="Material name"
              maxLength={255}
              required
              className="w-full rounded border border-gray-300 p-3"
            />
            <textarea
              value={materialDescription}
              onChange={(event) => setMaterialDescription(event.target.value)}
              placeholder="Description"
              maxLength={5000}
              required
              rows={3}
              className="w-full rounded border border-gray-300 p-3"
            />
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(event) => setMaterialImage(event.target.files?.[0] ?? null)}
              required
              className="w-full rounded border border-gray-300 p-3"
            />
            <button disabled={saving} className="rounded bg-[#C40D2E] px-4 py-3 font-semibold text-white disabled:opacity-50">
              Add case material
            </button>
          </form>
          {loading ? <p className="text-gray-500">Loading...</p> : (
            <ul className="divide-y">
              {materials.map((material) => (
                <li key={material.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {material.image_path && (
                      <img src={material.image_path} alt="" className="h-12 w-12 rounded object-cover" />
                    )}
                    <div className="min-w-0">
                      <p className="font-medium">{material.material}</p>
                      <p className="truncate text-sm text-gray-500">{material.description}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete("material", material)}
                    className="shrink-0 text-sm font-medium text-red-700 hover:underline"
                  >
                    Delete
                  </button>
                </li>
              ))}
              {materials.length === 0 && <li className="py-3 text-sm text-gray-500">No case materials yet.</li>}
            </ul>
          )}
        </article>
      </div>
    </section>
  );
}

export default CatalogueOptionsManagement;

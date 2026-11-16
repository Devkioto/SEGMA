import { useEffect, useState } from "react";
import { getCategories } from "../../services/CategorieApi";
import { getCaseMaterials } from "../../services/CaseMaterialsApi";
import {
  createAdminCategory,
  createAdminCaseMaterial,
  deleteAdminCategory,
  deleteAdminCaseMaterial,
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
  const [materialName, setMaterialName] = useState("");
  const [materialDescription, setMaterialDescription] = useState("");
  const [materialImage, setMaterialImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const reload = async () => {
    const [categoryResponse, materialResponse] = await Promise.all([
      getCategories(),
      getCaseMaterials(),
    ]);
    setCategories(categoryResponse.data?.data ?? categoryResponse.data);
    setMaterials(materialResponse.data?.data ?? materialResponse.data);
  };

  useEffect(() => {
    let active = true;
    Promise.all([getCategories(), getCaseMaterials()])
      .then(([categoryResponse, materialResponse]) => {
        if (!active) return;
        const categoryList = categoryResponse.data?.data ?? categoryResponse.data;
        const materialList = materialResponse.data?.data ?? materialResponse.data;
        if (!Array.isArray(categoryList) || !Array.isArray(materialList)) {
          throw new Error("Catalogue options response was invalid.");
        }
        setCategories(categoryList);
        setMaterials(materialList);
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
      await createAdminCategory(categoryName.trim());
      await reload();
      setCategoryName("");
      setSuccessMessage("Category added.");
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setSaving(false);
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
          Add catalogue categories and watch case materials. Options already used by watches are protected from deletion.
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
          <h3 className="text-lg font-semibold text-gray-800">Categories</h3>
          <form onSubmit={handleCreateCategory} className="flex gap-2">
            <input
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
              placeholder="Category name"
              maxLength={255}
              required
              className="min-w-0 flex-1 rounded border border-gray-300 p-3"
            />
            <button disabled={saving} className="rounded bg-[#C40D2E] px-4 font-semibold text-white disabled:opacity-50">
              Add
            </button>
          </form>
          {loading ? <p className="text-gray-500">Loading...</p> : (
            <ul className="divide-y">
              {categories.map((category) => (
                <li key={category.id} className="flex items-center justify-between gap-3 py-3">
                  <span>{category.name}</span>
                  <button
                    type="button"
                    onClick={() => handleDelete("category", category)}
                    className="text-sm font-medium text-red-700 hover:underline"
                  >
                    Delete
                  </button>
                </li>
              ))}
              {categories.length === 0 && <li className="py-3 text-sm text-gray-500">No categories yet.</li>}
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

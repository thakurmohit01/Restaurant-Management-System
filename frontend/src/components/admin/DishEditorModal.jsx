import { useState } from "react";
import { Dialog } from "../common/Dialog";
import { DishOptions } from "../menu/DishOptions";
import { PhotoEditor } from "../menu/DishPhoto";

const NEW_CATEGORY = "__new__";

export function DishEditorModal({
  menu,
  index,
  error,
  busy,
  onClose,
  onSubmit,
  onDelete,
}) {
  const item = menu[index] || ["", "", "", "", true];
  const isExisting = Boolean(menu[index]);
  const categories = [...new Set(menu.map((x) => x[0]).filter(Boolean))];
  const initialCategory = item[0]
    ? categories.includes(item[0])
      ? item[0]
      : NEW_CATEGORY
    : "";
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [newCategory, setNewCategory] = useState(
    initialCategory === NEW_CATEGORY ? item[0] : "",
  );
  const isAddingCategory = selectedCategory === NEW_CATEGORY;
  const resolvedCategory = isAddingCategory
    ? newCategory.trim()
    : selectedCategory;

  return (
    <Dialog error={error} close={onClose}>
      <h3>{isExisting ? "Edit dish" : "Add dish"}</h3>
      <form className="editor" onSubmit={onSubmit}>
        <label>
          Dish name
          <input name="dish" required maxLength={100} defaultValue={item[1]} />
        </label>
        <label>
          Category
          <select
            name="categorySelect"
            required
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="">Choose category</option>
            {categories.map((c) => (
              <option value={c} key={c}>
                {c}
              </option>
            ))}
            <option value={NEW_CATEGORY}>+ Add new category</option>
          </select>
        </label>
        {isAddingCategory && (
          <label>
            New category name
            <input
              name="newCategory"
              required
              maxLength={60}
              placeholder="e.g. Specials, Beverages, Desserts"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              autoFocus
            />
          </label>
        )}
        <input type="hidden" name="category" value={resolvedCategory} />
        <label>
          Description
          <textarea name="description" maxLength={240} defaultValue={item[2]} />
        </label>
        <label>
          Price (INR)
          <input
            type="number"
            name="price"
            required
            min="1"
            max="100000"
            defaultValue={item[3]}
          />
        </label>
        <label>
          Diet
          <select name="diet" defaultValue={item[4] ? "veg" : "nonveg"}>
            <option value="veg">Vegetarian</option>
            <option value="nonveg">Non-vegetarian</option>
          </select>
        </label>
        <label className="checkbox-row">
          <input
            type="checkbox"
            name="hidden"
            defaultChecked={Boolean(item[6]?.hidden)}
          />
          <span>Hide dish from guest menu (chef or item unavailable)</span>
        </label>
        <PhotoEditor name={item[1]} initial={item[6]?.photo} />
        <DishOptions details={item[6]} />
        <button disabled={busy}>Save dish</button>
        {isExisting && (
          <button
            className="light"
            type="button"
            disabled={busy || menu.length === 1}
            onClick={() => {
              if (window.confirm("Remove " + item[1] + " from the menu?")) {
                onDelete();
              }
            }}
          >
            Delete dish
          </button>
        )}
      </form>
    </Dialog>
  );
}

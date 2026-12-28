import { useState } from "react";
import { api, apiUrl } from "../../api/client";

const samples = [
  "paneer tikka",
  "chicken malai kebab",
  "butter chicken",
  "dal makhani",
  "paneer lababdar",
  "garlic naan",
  "saffron pulao",
  "mango lassi",
  "gulab jamun",
];

export function DishPhoto({ name, photo }) {
  if (photo === "none") return null;
  if (photo) {
    return (
      <img
        loading="lazy"
        className="dish-photo"
        alt={name}
        src={apiUrl("photos/" + photo)}
      />
    );
  }
  const i = samples.indexOf(name.split(" (")[0].trim().toLowerCase());
  if (i < 0) return null;
  return (
    <span
      role="img"
      aria-label={name}
      className={"dish-photo sample dish-" + i}
    />
  );
}

export function PhotoEditor({ name, initial }) {
  const [photo, setPhoto] = useState(initial || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function upload(e) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    setError("");
    setLoading(true);
    try {
      if (
        file.size > 10000000 ||
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
      ) {
        throw Error("Choose a JPG, PNG or WebP up to 10 MB.");
      }
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      const size = Math.min(bitmap.width, bitmap.height);
      canvas.width = canvas.height = Math.min(600, size);
      canvas
        .getContext("2d")
        .drawImage(
          bitmap,
          (bitmap.width - size) / 2,
          (bitmap.height - size) / 2,
          size,
          size,
          0,
          0,
          canvas.width,
          canvas.height,
        );
      bitmap.close();
      const result = await api("manage/photo", {
        jpeg: canvas.toDataURL("image/jpeg", 0.83).split(",")[1],
      });
      if (!result) throw Error("Sign in again");
      setPhoto(result.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <fieldset>
      <legend>Dish photo</legend>
      <DishPhoto photo={photo} name={name} />
      <input type="hidden" name="photo" value={photo} />
      <input
        aria-label="Choose dish photo"
        disabled={loading}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={upload}
      />
      {loading && <p>Uploading…</p>}
      {error && <p role="alert">{error}</p>}
      <button
        type="button"
        disabled={loading}
        className="light"
        onClick={() => setPhoto("none")}
      >
        Remove photo
      </button>
      {photo && (
        <button
          type="button"
          className="light"
          disabled={loading}
          onClick={() => setPhoto("")}
        >
          Use sample if available
        </button>
      )}
    </fieldset>
  );
}

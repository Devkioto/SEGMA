export const getImage = (filename , directory = "Watch__img") => {
    try {
      return `/${directory}/${filename}`;
    } catch (err) {
      console.warn(`Image not found: ${filename}`);
      return null;
    }
  };
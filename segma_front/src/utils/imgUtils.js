export const getImage = (filename , directory = "WatchImgs") => {
    try {
      return `/${directory}/${filename}`;
    } catch (err) {
      console.warn(`Image not found: ${filename}`);
      return null;
    }
  };
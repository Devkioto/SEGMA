export const getImage = (filename , directory = "WatchImgs") => {
    try {
      return `/${directory}/${filename}`;
    } catch (err) {
      console.warn(`Image not found: ${filename}`);
      return null;
    }
  };
  export const getImageCommunity = (filename , directory = "community_img") => {
    try {
      return `/${directory}/${filename}`;
    } catch (err) {
      console.warn(`Image not found: ${filename}`);
      return null;
  }};
export const getVideo = (filename) => {
    if (!filename) return "";
    return `/WatchVedios/${filename}`;
};



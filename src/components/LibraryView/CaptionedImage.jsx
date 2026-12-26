import styles from './LibraryView.module.css';

// The caption is page text laid over the frame, so it follows the picture at any width.
export function CaptionedImage({ caption, className, alt, ...image }) {
  return <figure className={styles.frame}>
    <img className={className} alt={caption || alt} {...image}/>
    {caption && <figcaption className={styles.caption}>{caption}</figcaption>}
  </figure>;
}

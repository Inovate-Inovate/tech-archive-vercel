import styles from "./contentBox.module.css";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { calculateReadTime, parseMarkdownSections } from "../../utils/postUtils";

export default function ContentBox({
  content = "",
  blocks = [],
  activeSectionId = "",
}) {
  const markdownBlocks = blocks.length > 0 ? blocks : parseMarkdownSections(content);
  const sectionBlocks = markdownBlocks.filter((block) => block.title);
  const activeIndex = sectionBlocks.findIndex((block) => block.id === activeSectionId);
  const activeSection = activeIndex >= 0 ? sectionBlocks[activeIndex] : sectionBlocks[0];
  // Only the selected section is shown; Previous/Next and the sidebar switch it.
  const activeBlock = activeSection || markdownBlocks[0];
  const readTime = calculateReadTime(content);

  return (
    <>
      <div className={styles.container}>
        <div className={styles.contentHeader}>
          <div className={styles.subsectionTitle}>
            {activeSection?.title || "Content"}
          </div>
          <div className={styles.readTimeAndSecNum}>
            {readTime} min read
            {sectionBlocks.length > 0
              ? ` | Section ${(activeIndex >= 0 ? activeIndex : 0) + 1} of ${sectionBlocks.length}`
              : ""}
          </div>
        </div>
        <div className={styles.content}>
          {activeBlock && (
            <section
              key={activeBlock.id}
              id={activeBlock.id}
              className={styles.contentBlock}
            >
              <Markdown remarkPlugins={[remarkGfm]}>
                {activeBlock.markdown}
              </Markdown>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

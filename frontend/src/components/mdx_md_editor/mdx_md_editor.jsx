import {   MDXEditor } from '@mdxeditor/editor'
import {
  BlockTypeSelect,
  CodeToggle,
  CreateLink,
  DiffSourceToggleWrapper,
  imagePlugin,
  directivesPlugin,
  InsertImage,
  linkPlugin,
  markdownShortcutPlugin,
  AdmonitionDirectiveDescriptor,
  InsertAdmonition,
  ListsToggle,
  InsertThematicBreak,
  tablePlugin,
  InsertTable,
} from "@mdxeditor/editor";
import {
  headingsPlugin,
  codeBlockPlugin,
  codeMirrorPlugin,
  quotePlugin,
  linkDialogPlugin,
  listsPlugin,
  thematicBreakPlugin,
  UndoRedo,
  BoldItalicUnderlineToggles,
  toolbarPlugin,
  diffSourcePlugin,
} from "@mdxeditor/editor";

import "@mdxeditor/editor/style.css";
import "./mdx_md_editor.css";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags } from "@lezer/highlight";
import { uploadPostImage } from "../../utils/api";

const codeHighlightStyle = HighlightStyle.define([
  {
    tag: [
      tags.keyword,
      tags.operatorKeyword,
      tags.modifier,
      tags.controlKeyword,
      tags.definitionKeyword,
      tags.moduleKeyword,
    ],
    class: "mdx-tok-keyword",
  },
  {
    tag: [
      tags.name,
      tags.variableName,
      tags.propertyName,
      tags.macroName,
      tags.deleted,
      tags.character,
      tags.attributeName,
    ],
    class: "mdx-tok-name",
  },
  {
    tag: [
      tags.string,
      tags.special(tags.string),
      tags.url,
      tags.escape,
      tags.regexp,
      tags.atom,
      tags.bool,
    ],
    class: "mdx-tok-string",
  },
  {
    tag: [
      tags.number,
      tags.changed,
      tags.annotation,
      tags.self,
      tags.namespace,
      tags.constant(tags.name),
      tags.standard(tags.name),
    ],
    class: "mdx-tok-number",
  },
  {
    tag: [
      tags.typeName,
      tags.className,
      tags.function(tags.variableName),
      tags.labelName,
    ],
    class: "mdx-tok-type",
  },
  { tag: [tags.comment, tags.quote], class: "mdx-tok-comment" },
  { tag: [tags.tagName], class: "mdx-tok-tag" },
  {
    tag: [
      tags.operator,
      tags.angleBracket,
      tags.squareBracket,
      tags.brace,
      tags.punctuation,
      tags.derefOperator,
    ],
    class: "mdx-tok-operator",
  },
  {
    tag: [
      tags.heading,
      tags.heading1,
      tags.heading2,
      tags.heading3,
      tags.heading4,
      tags.heading5,
      tags.heading6,
      tags.strong,
      tags.emphasis,
    ],
    class: "mdx-tok-heading",
  },
  { tag: [tags.link], class: "mdx-tok-link" },
  { tag: [tags.invalid], class: "mdx-tok-invalid" },
]);

const codeMirrorExtensions = [syntaxHighlighting(codeHighlightStyle)];

function MdEditor( {initialMD, editorRef, handleEditorError, handleImageUploadError} ) {

  async function imageUploadHandler(file) {
    try {
      const response = await uploadPostImage(file);
      const imageUrl = response?.data?.imageUrl;
      if (!imageUrl) {
        throw new Error(response?.message || "Image upload failed");
      }
      return imageUrl;
    } catch (err) {
      const message =
        err?.message || err?.error || err?.msg || "Image upload failed";
      if (handleImageUploadError) {
        handleImageUploadError(message);
      } else {
        console.error(message);
      }
      throw err instanceof Error ? err : new Error(message);
    }
  }

  return (
    <MDXEditor
    ref={editorRef}
    onError={handleEditorError}
    className="mdx-dark-theme"
      markdown={initialMD}
      plugins={[
        headingsPlugin(),
        listsPlugin(),
        linkPlugin(),
        linkDialogPlugin(),
        quotePlugin(),
        markdownShortcutPlugin(),
        tablePlugin(),
        thematicBreakPlugin(),
        codeBlockPlugin({ defaultCodeBlockLanguage: 'txt'}),
        codeMirrorPlugin({codeBlockLanguages: {
    js: 'JavaScript',
    ts: 'TypeScript',
    bash: 'Bash',
    json: 'JSON',
    md: 'Markdown',
    txt: 'Text'
  }, codeMirrorExtensions}),
        directivesPlugin({ directiveDescriptors: [AdmonitionDirectiveDescriptor], escapeUnknownTextDirectives: true}),
        diffSourcePlugin({ viewMode: "source", codeMirrorExtensions }),
        imagePlugin({ imageUploadHandler }),
        toolbarPlugin({
          toolbarClassName: `${"toolbar"}`,
          toolbarContents: () => (
            <>
              <DiffSourceToggleWrapper>
                <InsertImage />
                <CodeToggle />
                <UndoRedo />
                <CreateLink />
                <InsertAdmonition />
                <ListsToggle />
                <InsertThematicBreak />
                <InsertTable />
                <BoldItalicUnderlineToggles />
                <BlockTypeSelect />
              </DiffSourceToggleWrapper>
            </>
          ),
        }),
      ]}
    />
  );
}

export default MdEditor;

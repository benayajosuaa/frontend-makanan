import Editor from "./editor";

// The browser session guard gates the content of this route.
export const instant = false;

export default function Page() {
  return <Editor />;
}

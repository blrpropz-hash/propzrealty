type SeoInput = {
  title?: string;
  description?: string;
  keywords?: string[];
};

const upsertMeta = (name: string, content: string) => {
  let tag = document.head.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute("name", name);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
};

const upsertPropertyMeta = (property: string, content: string) => {
  let tag = document.head.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null;
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute("property", property);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
};

export const applySeo = ({ title, description, keywords }: SeoInput) => {
  if (title) {
    document.title = title;
    upsertPropertyMeta("og:title", title);
    upsertMeta("twitter:title", title);
  }

  if (description) {
    upsertMeta("description", description);
    upsertPropertyMeta("og:description", description);
    upsertMeta("twitter:description", description);
  }

  if (keywords && keywords.length > 0) {
    upsertMeta("keywords", keywords.join(", "));
  }
};

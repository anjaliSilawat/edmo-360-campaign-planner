// shows every asset the way people will see it

export default function AssetPreview({ asset }) {
  const { type, channelId, content } = asset;

  if (type === "landing_page") {
    return (
      <div className="preview landing-page">
        <h4>{content.headline}</h4>
        <p>{content.subheadline}</p>
        <p>{content.about}</p>
        <ul>
          {content.points.map((point, i) => (
            <li key={i}>{point}</li>
          ))}
        </ul>
        <span className="fake-button">{content.buttonText}</span>
      </div>
    );
  }

  if (type === "registration_form") {
    return (
      <div className="preview form-preview">
        <h4>{content.title}</h4>
        {content.fields.map((field, i) => (
          <label
            key={i}
            className={field.type === "checkbox" ? "check" : "field"}
          >
            {field.type === "checkbox" && <input type="checkbox" disabled />}
            <span>
              {field.label}
              {field.required && " *"}
            </span>
            {field.type !== "checkbox" && <input disabled />}
          </label>
        ))}
        <span className="fake-button">{content.buttonText}</span>
      </div>
    );
  }

  if (channelId === "google_search") {
    return (
      <div className="preview google-ad">
        <p className="small-text">
          <b>Sponsored</b> · connected.example.edu
        </p>
        <h4>
          {content.headline1} | {content.headline2} | {content.headline3}
        </h4>
        <p>
          {content.description1} {content.description2}
        </p>
      </div>
    );
  }

  if (channelId === "email") {
    return (
      <div className="preview">
        <p className="muted small-text">From: Connected University</p>
        <h4>{content.subject}</h4>
        <p className="long-text">{content.body}</p>
      </div>
    );
  }

  if (channelId === "retargeting") {
    return (
      <div className="preview banner-ad">
        <h4>{content.shortHeadline}</h4>
        <p>{content.longHeadline}</p>
        <p className="small-text">{content.description}</p>
      </div>
    );
  }

  // linkedin and meta have a text and a headline, organic posts only a text
  return (
    <div className="preview">
      <p className="small-text">
        <b>Connected University</b>
        {content.headline && " · Sponsored"}
      </p>
      <p className="long-text">{content.text || content.post}</p>
      {content.headline && <h4>{content.headline}</h4>}
    </div>
  );
}

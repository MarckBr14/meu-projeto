
import { useEffect, useRef } from "react";
import Typed from "typed.js";

function TypedText() {
  const typedElement = useRef(null);

  useEffect(() => {
    const typingEffect = new Typed(typedElement.current, {
      strings: ["Finanças", "Contas"],
      loop: true,
      typeSpeed: 100,
      backSpeed: 80,
      backDelay: 2000,
    });

    return () => {
      typingEffect.destroy();
    };
  }, []);

  return <span ref={typedElement} className="typedText"></span>;
}

export default TypedText;

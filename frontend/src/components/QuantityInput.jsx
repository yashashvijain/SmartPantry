// The amount on a jar's label. Click it to type an exact number.
const QuantityInput = ({ item, quantity, onCommit }) => {
  const commit = (event) => {
    const field = event.target;
    const typed = Number(field.value.replace(',', '.'));
    if (field.value.trim() === '' || !Number.isFinite(typed) || typed < 0) {
      field.value = quantity;
    } else if (typed !== quantity) {
      onCommit(typed);
      // If this asks to remove the jar and the user keeps it, the old amount still stands
      if (typed === 0) field.value = quantity;
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') event.target.value = quantity;
    if (event.key === 'Enter' || event.key === 'Escape') event.target.blur();
  };

  return (
    <input
      // A new amount from the buttons or the server replaces what is shown
      key={quantity}
      type="text"
      inputMode="decimal"
      defaultValue={quantity}
      onFocus={(event) => event.target.select()}
      onBlur={commit}
      onKeyDown={handleKeyDown}
      maxLength={7}
      aria-label={`Amount of ${item.name} in ${item.unit}`}
      title="Click to type an amount"
      className="jar-amount"
      style={{ width: `${Math.max(String(quantity).length, 2) + 1.5}ch` }}
    />
  );
};

export default QuantityInput;

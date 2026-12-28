import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import EnlaceVencido from "./EnlaceVencido";

describe("EnlaceVencido", () => {
  it("explica el problema y lleva al acceso", async () => {
    render(<EnlaceVencido />);
    expect(screen.getByText(/ya no sirve/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /ir al acceso/i }));
    expect(window.location.hash).toBe("#/acceso");
  });
});

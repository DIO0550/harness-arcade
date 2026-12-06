import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, test } from "vitest";
import { routes } from "../routes";

test("/ を開くとトップページが表示される", async () => {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ["/"] })} />);
  expect(await screen.findByRole("heading", { name: "arcade" })).toBeInTheDocument();
});

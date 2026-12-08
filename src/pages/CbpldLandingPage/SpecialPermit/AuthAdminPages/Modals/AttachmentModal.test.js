import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import axios from "axios";
import AttachmentModal from "./AttachmentModal";

jest.mock("axios");
jest.mock("react-pdf", () => ({
  Document: () => <div data-testid="pdf" />,
  Page: () => null,
  pdfjs: { GlobalWorkerOptions: {} },
}));
jest.mock("react-viewer", () => () => null);
jest.mock("react-simple-image-viewer", () => () => null);

const TAF = "Traffic Assistance Form";
const files = {
  request_letter: "uploaded_files/event/1/rl.jpg",
  traffic_assistance_form: "uploaded_files/event/1/taf.pdf",
};

const renderModal = (applicationType, props = {}) =>
  render(
    <AttachmentModal
      openModal
      toggleModal={() => {}}
      uploadedFiles={files}
      applicationType={applicationType}
      {...props}
    />,
  );

beforeEach(() => {
  axios.mockReset();
  axios.mockResolvedValue({ data: new Blob([], { type: "application/pdf" }) });
});

describe("AttachmentModal - Traffic Assistance Form", () => {
  it.each([
    "event",
    "motorcade",
    "parade",
    "recorrida",
    "use_of_government_property",
  ])("shows the tab for %s", (type) => {
    renderModal(type);
    // nav link + tab pane heading
    expect(screen.getAllByText(TAF).length).toBeGreaterThan(0);
    // nav order: right after Request Letter
    const navTabs = Array.from(document.querySelectorAll(".nav-link p")).map(
      (p) => p.textContent,
    );
    expect(navTabs.slice(0, 2)).toEqual(["Request Letter", TAF]);
  });

  it.each(["mayors_permit", "good_moral", "occupational_permit"])(
    "does not show the tab for %s",
    (type) => {
      renderModal(type);
      expect(screen.queryByText(TAF)).toBeNull();
    },
  );

  it.each([
    [false, "/api/admin/attachment"],
    [true, "/api/client/attachment"],
  ])("fetches the file on click (isClient=%s)", async (isClient, url) => {
    renderModal("motorcade", { isClient });
    fireEvent.click(screen.getAllByText(TAF)[0]);
    await waitFor(() =>
      expect(axios).toHaveBeenCalledWith(
        expect.objectContaining({
          url,
          params: { filepath: files.traffic_assistance_form },
        }),
      ),
    );
  });

  it("does not fetch when the file was not uploaded", async () => {
    render(
      <AttachmentModal
        openModal
        toggleModal={() => {}}
        uploadedFiles={{ request_letter: "rl.jpg" }}
        applicationType="parade"
      />,
    );
    fireEvent.click(screen.getAllByText(TAF)[0]);
    await waitFor(() => expect(axios).toHaveBeenCalledTimes(1)); // request letter only
    expect(axios).not.toHaveBeenCalledWith(
      expect.objectContaining({ params: { filepath: undefined } }),
    );
  });
});

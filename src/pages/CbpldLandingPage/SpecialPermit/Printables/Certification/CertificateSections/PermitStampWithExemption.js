import React from "react";
import moment from "moment";
export default function PermitStampWithExemption({
  exemptedCases,
  dateIssued,
  approvedBy,
  ordinance,
}) {
  const toPascalCaseWithSpaces = (str = "") => {
    return str
      .replace(/[_\s]+/g, " ")
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  };
  return (
    <div className="footer-left" style={{ padding: "20px" }}>
      <p className="fw-bold">{`EXEMPTED PER ${ordinance ?? ""}`}</p>
      {exemptedCases && (
        <p className="fw-bold">{`(${toPascalCaseWithSpaces(exemptedCases)})`}</p>
      )}
      <p>
        Date of Official Receipt issued:{" "}
        <strong>{moment(dateIssued).format("MM/DD/YYYY")}</strong>
      </p>
      <p>
        Prepared by: <strong>{approvedBy}</strong>
      </p>
    </div>
  );
}

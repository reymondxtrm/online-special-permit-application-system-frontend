import React from "react";
import moment from "moment";

export default function PermitStamp({ orNo, ORDate, approvedBy }) {
  return (
    <div className="footer-left" style={{ padding: "20px" }}>
      <p>
        Official Receipt No : <strong>{orNo}</strong>
      </p>
      <p>
        Date of Official Receipt issued:{" "}
        <strong>{moment(ORDate).format("MM/DD/YYYY")}</strong>
      </p>
      <p>
        Prepared by: <strong>{approvedBy}</strong>
      </p>
    </div>
  );
}

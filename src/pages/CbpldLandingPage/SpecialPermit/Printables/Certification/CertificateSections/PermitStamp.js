import React from "react";
import moment from "moment";

export default function PermitStamp({ orNo, ORDate, approvedBy }) {
  return (
    <div className="footer-left" style={{ padding: "20px" }}>
      <p>
        O.R. No. : <strong>{orNo}</strong>
      </p>
      <p>
        Date of O.R. issued: <strong>{moment(ORDate).format("MM/DD/YYYY")}</strong>
      </p>
      <p>
        {moment().format("MM/DD/YYYY hh:mm A")} by: {approvedBy}
      </p>
    </div>
  );
}

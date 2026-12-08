create table users (
    email       text,
    password    text,       -- null if not set
    has_admin   boolean,
    data_limit  int
);

create table torrents (
    name        text,
    uploaded_by text,       -- email
    uploaded_on timestamp,
    file_count  integer,
    file_size   integer,
    libraries   text[],
    status      text,
    path        text
);

create table nonces (
    hash        text,
    email        text,
    purpose     text,
    consumed    boolean,
    expires     timestamp
);

create table libraries (
    name        text,
    owners      text[],
    readers     text[],
    path        text
);
